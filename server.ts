import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import {
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
  MAX_JSON_BODY_SIZE,
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
  SERVER_PORT,
  SUPPORTED_LANGUAGES,
} from './src/constants.ts';
import { SlidingWindowRateLimiter } from './src/lib/cache.ts';
import {
  validateAqiReading,
  validateChatMessage,
  validateCity,
  validateCoordinates,
  validateUserProfile,
} from './src/lib/validation.ts';
import {
  fetchLiveAqi,
  GeminiServiceError,
  generateCompanionPlan,
  sendCompanionChat,
} from './src/services/geminiService.ts';
import type { ChatMessage, Coordinates, LanguageCode } from './src/types/index.ts';

const planRateLimiter = new SlidingWindowRateLimiter(
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
);
const chatRateLimiter = new SlidingWindowRateLimiter(
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
);

function getClientKey(req: Request): string {
  return req.ip || 'anonymous';
}

function isSupportedLanguage(value: unknown): value is LanguageCode {
  return typeof value === 'string' && SUPPORTED_LANGUAGES.includes(value as LanguageCode);
}

function sendGeminiError(res: Response, err: unknown): void {
  if (err instanceof GeminiServiceError) {
    const statusMap: Record<GeminiServiceError['code'], number> = {
      INVALID_INPUT: 400,
      MISSING_API_KEY: 503,
      EMPTY_RESPONSE: 502,
      MALFORMED_JSON: 502,
      API_ERROR: 502,
    };
    res.status(statusMap[err.code]).json({ error: err.message });
    return;
  }
  res.status(500).json({ error: 'Unexpected server error.' });
}

function wrapAsync(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response) => void {
  return (req: Request, res: Response): void => {
    void handler(req, res);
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

/**
 * Builds and configures the Express application for SaafHawa API routes.
 *
 * @returns Configured Express application instance.
 */
export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: MAX_JSON_BODY_SIZE }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post(
    '/api/aqi',
    wrapAsync(async (req: Request, res: Response) => {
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
        const reading = await fetchLiveAqi({
          city: cityCheck.value,
          language,
          coordinates,
        });
        res.json(reading);
      } catch (err) {
        sendGeminiError(res, err);
      }
    }),
  );

  app.post(
    '/api/plan',
    wrapAsync(async (req: Request, res: Response) => {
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
        sendGeminiError(res, err);
      }
    }),
  );

  app.post(
    '/api/chat',
    wrapAsync(async (req: Request, res: Response) => {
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
      const history = parseChatHistory(body.history);

      try {
        const reply = await sendCompanionChat({
          profile: profileCheck.value,
          aqi: aqiCheck,
          history,
          message: msgCheck.value,
        });
        res.json(reply);
      } catch (err) {
        sendGeminiError(res, err);
      }
    }),
  );

  return app;
}

async function startServer(): Promise<void> {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(SERVER_PORT, '0.0.0.0');
}

if (process.env.NODE_ENV !== 'test') {
  void startServer();
}
