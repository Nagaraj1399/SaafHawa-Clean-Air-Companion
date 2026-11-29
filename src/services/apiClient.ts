import {
  AQI_CACHE_TTL_MS,
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
  PLAN_CACHE_TTL_MS,
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
} from '../constants.ts';
import { SlidingWindowRateLimiter, TtlCache } from '../lib/cache.ts';
import { sanitizeText } from '../lib/sanitize.ts';
import { validateAqiReading, validateCompanionPlan } from '../lib/validation.ts';
import type {
  AqiReading,
  ChatMessage,
  CompanionPlan,
  Coordinates,
  LanguageCode,
  UserProfile,
} from '../types/index.ts';

/** Error codes produced by the browser-side API client. */
export type ApiClientErrorCode = 'RATE_LIMITED' | 'NETWORK_ERROR' | 'INVALID_RESPONSE';

/** Typed error thrown when calling backend API endpoints fails. */
export class ApiClientError extends Error {
  public readonly code: ApiClientErrorCode;

  /**
   * Creates an `ApiClientError`.
   *
   * @param code - Structured client error classification.
   * @param message - Safe human-readable message.
   */
  public constructor(code: ApiClientErrorCode, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
  }
}

const clientAqiCache = new TtlCache<AqiReading>(AQI_CACHE_TTL_MS);
const clientPlanCache = new TtlCache<CompanionPlan>(PLAN_CACHE_TTL_MS);
const clientPlanLimiter = new SlidingWindowRateLimiter(
  PLAN_RATE_LIMIT_MAX,
  PLAN_RATE_LIMIT_WINDOW_MS,
);
const clientChatLimiter = new SlidingWindowRateLimiter(
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
);

/**
 * Resets client-side caches and rate limiters (used in automated tests).
 */
export function resetClientState(): void {
  clientAqiCache.clear();
  clientPlanCache.clear();
  clientPlanLimiter.reset();
  clientChatLimiter.reset();
}

function makeAqiKey(city: string, language: LanguageCode, coordinates?: Coordinates): string {
  const coords = coordinates ? `${String(coordinates.lat)},${String(coordinates.lng)}` : 'none';
  return `${city.trim().toLowerCase()}::${language}::${coords}`;
}

function makePlanKey(profile: UserProfile, aqi: AqiReading): string {
  return [
    profile.city.trim().toLowerCase(),
    profile.language,
    String(profile.hasKids),
    String(profile.hasElderly),
    String(profile.hasAsthma),
    profile.commuteMode,
    profile.outdoorActivity,
    profile.homeType,
    profile.budget,
    String(aqi.aqi),
    String(aqi.isManualFallback),
  ].join('|');
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError('NETWORK_ERROR', 'Network request failed.');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
    const message =
      body && typeof body.error === 'string' ? body.error : 'Server rejected request.';
    throw new ApiClientError('NETWORK_ERROR', message);
  }

  return (await response.json()) as T;
}

/**
 * Requests live Search-grounded AQI data from `/api/aqi` with a 15-minute client cache.
 *
 * @param city - Validated city name.
 * @param language - Active language code.
 * @param coordinates - Optional GPS coordinates.
 * @returns Validated `AqiReading`.
 */
export async function requestLiveAqi(
  city: string,
  language: LanguageCode,
  coordinates?: Coordinates,
): Promise<AqiReading> {
  const key = makeAqiKey(city, language, coordinates);
  const cached = clientAqiCache.get(key);
  if (cached) {
    return cached;
  }
  const raw = await postJson<unknown>('/api/aqi', { city, language, coordinates });
  const validated = validateAqiReading(raw, city);
  if (!validated) {
    throw new ApiClientError('INVALID_RESPONSE', 'Received malformed AQI response.');
  }
  clientAqiCache.set(key, validated);
  return validated;
}

/**
 * Requests a personalised 3-tab plan from `/api/plan` with 30-minute caching and
 * client-side rate limiting (`1 plan / 10s`).
 *
 * @param profile - Validated user household profile.
 * @param aqi - Current or manual AQI reading.
 * @returns Validated `CompanionPlan`.
 */
export async function requestCompanionPlan(
  profile: UserProfile,
  aqi: AqiReading,
): Promise<CompanionPlan> {
  const key = makePlanKey(profile, aqi);
  const cached = clientPlanCache.get(key);
  if (cached) {
    return cached;
  }
  if (!clientPlanLimiter.allow('plan')) {
    throw new ApiClientError('RATE_LIMITED', 'Plan rate limit exceeded.');
  }
  const raw = await postJson<unknown>('/api/plan', { profile, aqi });
  const validated = validateCompanionPlan(raw);
  if (!validated) {
    throw new ApiClientError('INVALID_RESPONSE', 'Received malformed plan response.');
  }
  clientPlanCache.set(key, validated);
  return validated;
}

/**
 * Sends a contextual follow-up chat question to `/api/chat` enforcing the
 * `10 chats / min` client-side sliding-window rate limit.
 *
 * @param profile - Active user profile.
 * @param aqi - Active AQI reading.
 * @param history - Recent chat history.
 * @param message - Validated follow-up message.
 * @returns Sanitized reply text and refusal status.
 */
export async function requestCompanionChat(
  profile: UserProfile,
  aqi: AqiReading,
  history: readonly ChatMessage[],
  message: string,
): Promise<{ reply: string; isOffTopicRefusal: boolean }> {
  if (!clientChatLimiter.allow('chat')) {
    throw new ApiClientError('RATE_LIMITED', 'Chat rate limit exceeded.');
  }
  const raw = await postJson<unknown>('/api/chat', { profile, aqi, history, message });
  if (typeof raw !== 'object' || raw === null) {
    throw new ApiClientError('INVALID_RESPONSE', 'Received malformed chat response.');
  }
  const candidate = raw as { reply?: unknown; isOffTopicRefusal?: unknown };
  if (typeof candidate.reply !== 'string' || !candidate.reply.trim()) {
    throw new ApiClientError('INVALID_RESPONSE', 'Received empty chat reply.');
  }
  return {
    reply: sanitizeText(candidate.reply, 1200),
    isOffTopicRefusal: Boolean(candidate.isOffTopicRefusal),
  };
}
