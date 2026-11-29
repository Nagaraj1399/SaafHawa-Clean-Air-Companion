import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import {
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
  INDEX_CACHE_CONTROL,
  MAX_JSON_BODY_SIZE,
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
  SERVER_CSP_HEADER,
  SERVER_PERMISSIONS_POLICY,
  STATIC_CACHE_CONTROL,
  SUPPORTED_LANGUAGES,
} from '../constants.ts';
import { SlidingWindowRateLimiter } from '../lib/cache.ts';
import {
  validateAqiReading,
  validateChatMessage,
  validateCity,
  validateCoordinates,
  validateUserProfile,
} from '../lib/validation.ts';
import {
  fetchLiveAqi,
  GeminiServiceError,
  generateCompanionPlan,
  sendCompanionChat,
} from '../services/geminiService.ts';
import type { ChatMessage, Coordinates, LanguageCode } from '../types/index.ts';

/** Options controlling Express application setup. */
export interface CreateAppOptions {
  serveStatic?: boolean;
  distDir?: string;
}

const planRateLimiter = new SlidingWindowRateLimiter(
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
);
const chatRateLimiter = new SlidingWindowRateLimiter(
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
);

/**
 * Resets server-side sliding-window rate limiters (used in automated tests).
 */
export function resetServerRateLimiters(): void {
  planRateLimiter.reset();
  chatRateLimiter.reset();
}

function getClientKey(req: Request): string {
  return String(req.ip);
}

function isSupportedLanguage(value: unknown): value is LanguageCode {
  return typeof value === 'string' && SUPPORTED_LANGUAGES.includes(value as LanguageCode);
}

function mapGeminiStatus(code: GeminiServiceError['code']): number {
  const statusMap: Record<GeminiServiceError['code'], number> = {
    INVALID_INPUT: 400,
    MISSING_API_KEY: 503,
    EMPTY_RESPONSE: 502,
    MALFORMED_JSON: 502,
    API_ERROR: 502,
  };
  return statusMap[code];
}

function handleRouteError(err: unknown, res: Response, next: NextFunction): void {
  if (err instanceof GeminiServiceError) {
    res.status(mapGeminiStatus(err.code)).json({ error: err.message });
    return;
  }
  next(err);
}

function wrapAsync(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    void handler(req, res, next);
  };
}

function parseChatHistory(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: ChatMessage[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const record = item as Record<string, unknown>;
    if (
      (record.role === 'user' || record.role === 'assistant') &&
      typeof record.text === 'string' &&
      typeof record.id === 'string' &&
      typeof record.timestamp === 'string'
    ) {
      result.push({
        id: record.id,
        role: record.role,
        text: record.text,
        timestamp: record.timestamp,
        isOffTopicRefusal: Boolean(record.isOffTopicRefusal),
      });
    }
  }
  return result;
}

function applySecurityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Content-Security-Policy', SERVER_CSP_HEADER);
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Permissions-Policy', SERVER_PERMISSIONS_POLICY);
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}

function setStaticCacheHeaders(res: Response, filePath: string): void {
  const isHtml = filePath.endsWith('.html');
  res.setHeader('Cache-Control', isHtml ? INDEX_CACHE_CONTROL : STATIC_CACHE_CONTROL);
}

function serverErrorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const candidate = err as { type?: string };
  if (candidate.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload exceeds 10kb limit.' });
    return;
  }
  if (candidate.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON body.' });
    return;
  }
  res.status(500).json({ error: 'Internal server error.' });
}

function registerAqiRoute(app: express.Express): void {
  app.post(
    '/api/aqi',
    wrapAsync(async (req: Request, res: Response, next: NextFunction) => {
      const body = req.body as Record<string, unknown>;
      const cityCheck = validateCity(body.city);
      if (!cityCheck.ok) {
        res.status(400).json({ error: 'Invalid city input.' });
        return;
      }
      const language: LanguageCode = isSupportedLanguage(body.language) ? body.language : 'en';
      let coordinates: Coordinates | undefined;
      if (body.coordinates !== undefined && body.coordinates !== null) {
        const rawCoords = body.coordinates as Record<string, unknown>;
        const coordCheck = validateCoordinates(rawCoords.lat, rawCoords.lng);
        if (!coordCheck.ok) {
          res.status(400).json({ error: 'Invalid coordinates.' });
          return;
        }
        coordinates = coordCheck.value;
      }
      try {
        const reading = await fetchLiveAqi({ city: cityCheck.value, language, coordinates });
        res.json(reading);
      } catch (err) {
        handleRouteError(err, res, next);
      }
    }),
  );
}

function registerPlanRoute(app: express.Express): void {
  app.post(
    '/api/plan',
    wrapAsync(async (req: Request, res: Response, next: NextFunction) => {
      if (!planRateLimiter.allow(getClientKey(req))) {
        res.status(429).json({ error: 'Too many plan requests. Please wait 10 seconds.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const profileCheck = validateUserProfile(body.profile);
      if (!profileCheck.ok) {
        res.status(400).json({ error: 'Invalid household profile.' });
        return;
      }
      const aqiCheck = validateAqiReading(body.aqi, profileCheck.value.city);
      if (!aqiCheck) {
        res.status(400).json({ error: 'Invalid AQI reading context.' });
        return;
      }
      try {
        const plan = await generateCompanionPlan(profileCheck.value, aqiCheck);
        res.json(plan);
      } catch (err) {
        handleRouteError(err, res, next);
      }
    }),
  );
}

function registerChatRoute(app: express.Express): void {
  app.post(
    '/api/chat',
    wrapAsync(async (req: Request, res: Response, next: NextFunction) => {
      if (!chatRateLimiter.allow(getClientKey(req))) {
        res.status(429).json({ error: 'Chat rate limit reached (10 messages/minute).' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const profileCheck = validateUserProfile(body.profile);
      const msgCheck = validateChatMessage(body.message);
      if (!profileCheck.ok || !msgCheck.ok) {
        res.status(400).json({ error: 'Invalid chat request.' });
        return;
      }
      const aqiCheck = validateAqiReading(body.aqi, profileCheck.value.city);
      if (!aqiCheck) {
        res.status(400).json({ error: 'Invalid AQI reading context.' });
        return;
      }
      try {
        const reply = await sendCompanionChat({
          profile: profileCheck.value,
          aqi: aqiCheck,
          history: parseChatHistory(body.history),
          message: msgCheck.value,
        });
        res.json(reply);
      } catch (err) {
        handleRouteError(err, res, next);
      }
    }),
  );
}

/**
 * Builds and configures the Express application with security headers, gzip compression,
 * strict body limits, API endpoints, and optional production static asset serving.
 *
 * @param options - Optional static serving configuration.
 * @returns Configured Express application instance.
 */
export function createApp(options: CreateAppOptions = {}): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(compression());
  app.use(applySecurityHeaders);
  app.use(express.json({ limit: MAX_JSON_BODY_SIZE }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  registerAqiRoute(app);
  registerPlanRoute(app);
  registerChatRoute(app);

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (options.serveStatic) {
    const resolvedDist = options.distDir ?? path.resolve(process.cwd(), 'dist');
    app.use(express.static(resolvedDist, { setHeaders: setStaticCacheHeaders }));
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', INDEX_CACHE_CONTROL);
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  app.use(serverErrorMiddleware);
  return app;
}
