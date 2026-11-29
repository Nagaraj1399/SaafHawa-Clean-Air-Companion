import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  AQI_CACHE_TTL_MS,
  GEMINI_MODEL,
  GEMINI_USER_AGENT,
  MAX_OUTPUT_TOKENS_AQI,
  MAX_OUTPUT_TOKENS_CHAT,
  MAX_OUTPUT_TOKENS_PLAN,
  PLAN_CACHE_TTL_MS,
} from '../constants.ts';
import { TtlCache } from '../lib/cache.ts';
import {
  buildAqiPrompt,
  buildChatPrompt,
  buildPlanPrompt,
  SYSTEM_INSTRUCTION_AQI,
  SYSTEM_INSTRUCTION_CHAT,
  SYSTEM_INSTRUCTION_PLAN,
} from '../lib/promptBuilder.ts';
import { sanitizeSources, sanitizeText } from '../lib/sanitize.ts';
import {
  validateAqiReading,
  validateChatMessage,
  validateCity,
  validateCompanionPlan,
  validateCoordinates,
  validateUserProfile,
} from '../lib/validation.ts';
import type {
  AqiReading,
  ChatMessage,
  CompanionPlan,
  Coordinates,
  LanguageCode,
  UserProfile,
} from '../types/index.ts';

/** Error codes thrown by `geminiService` for deterministic upstream handling. */
export type GeminiErrorCode =
  'MISSING_API_KEY' | 'INVALID_INPUT' | 'EMPTY_RESPONSE' | 'MALFORMED_JSON' | 'API_ERROR';

/** Structured error thrown by `geminiService`. */
export class GeminiServiceError extends Error {
  public readonly code: GeminiErrorCode;

  /**
   * Creates a typed `GeminiServiceError`.
   *
   * @param code - Machine-readable error classification.
   * @param message - Safe diagnostic message without secret leakage.
   */
  public constructor(code: GeminiErrorCode, message: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
  }
}

/** Minimal interface matching `@google/genai` `GoogleGenAI.models.generateContent`. */
export interface GeminiClientLike {
  models: {
    generateContent: (params: {
      model: string;
      contents: string;
      config?: Record<string, unknown>;
    }) => Promise<{
      text?: string;
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
          }>;
        };
      }>;
    }>;
  };
}

/** Input parameters for fetching live Search-grounded CPCB AQI data. */
export interface FetchAqiInput {
  city: string;
  language: LanguageCode;
  coordinates?: Coordinates;
}

/** Input parameters for sending a contextual follow-up chat message. */
export interface SendChatInput {
  profile: UserProfile;
  aqi: AqiReading;
  history: readonly ChatMessage[];
  message: string;
}

/** Structured response returned by `sendCompanionChat`. */
export interface ChatReply {
  reply: string;
  isOffTopicRefusal: boolean;
}

const aqiCache = new TtlCache<AqiReading>(AQI_CACHE_TTL_MS);
const planCache = new TtlCache<CompanionPlan>(PLAN_CACHE_TTL_MS);

const ACTION_ITEM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    timeframe: { type: Type.STRING },
    exposureReductionPct: { type: Type.NUMBER },
    co2SavedKgPerWeek: { type: Type.NUMBER },
    healthBenefit: { type: Type.STRING },
    why: { type: Type.STRING },
  },
  required: [
    'id',
    'title',
    'description',
    'timeframe',
    'exposureReductionPct',
    'co2SavedKgPerWeek',
    'healthBenefit',
    'why',
  ],
};

const COMPANION_PLAN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    dailyRoutine: { type: Type.ARRAY, items: ACTION_ITEM_SCHEMA },
    indoorHacks: { type: Type.ARRAY, items: ACTION_ITEM_SCHEMA },
    sustainableSwaps: { type: Type.ARRAY, items: ACTION_ITEM_SCHEMA },
  },
  required: ['summary', 'dailyRoutine', 'indoorHacks', 'sustainableSwaps'],
};

/**
 * Instantiates the server-side `@google/genai` SDK client from `process.env.GEMINI_API_KEY`.
 *
 * @returns Configured `GoogleGenAI` client instance.
 */
export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError('MISSING_API_KEY', 'GEMINI_API_KEY is not configured on server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': GEMINI_USER_AGENT,
      },
    },
  });
}

/**
 * Clears in-memory AQI and plan TTL caches (used primarily in automated tests).
 */
export function clearServiceCaches(): void {
  aqiCache.clear();
  planCache.clear();
}

function parseModelJson(rawText: string): unknown {
  const stripped = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? stripped.slice(firstBrace, lastBrace + 1)
      : stripped;

  try {
    return JSON.parse(jsonSlice) as unknown;
  } catch {
    throw new GeminiServiceError('MALFORMED_JSON', 'Model returned invalid JSON.');
  }
}

function buildAqiCacheKey(city: string, language: LanguageCode, coordinates?: Coordinates): string {
  const coordPart = coordinates ? `${String(coordinates.lat)},${String(coordinates.lng)}` : 'none';
  return `${city.toLowerCase()}::${language}::${coordPart}`;
}

function buildPlanCacheKey(profile: UserProfile, aqi: AqiReading): string {
  const aqiBucket = Math.floor(aqi.aqi / 25) * 25;
  return [
    profile.city.toLowerCase(),
    profile.language,
    String(profile.hasKids),
    String(profile.hasElderly),
    String(profile.hasAsthma),
    profile.commuteMode,
    profile.outdoorActivity,
    profile.homeType,
    profile.budget,
    String(aqiBucket),
  ].join('|');
}

function detectRefusal(reply: string): boolean {
  const lowered = reply.toLowerCase();
  return (
    lowered.includes('air quality') &&
    (lowered.includes('only help') ||
      lowered.includes('outside my scope') ||
      lowered.includes('cannot help with') ||
      lowered.includes('can only assist'))
  );
}

/**
 * Fetches live CPCB AQI, PM2.5, PM10, 24-hour outlook, and verified grounding sources via
 * `gemini-2.5-flash` with Google Search grounding, backed by a 15-minute TTL cache.
 *
 * @param input - Validated city, language, and optional coordinates.
 * @param client - Optional injected Gemini client for deterministic testing.
 * @returns Validated `AqiReading` with sanitized HTTPS citations.
 */
export async function fetchLiveAqi(
  input: FetchAqiInput,
  client?: GeminiClientLike,
): Promise<AqiReading> {
  const cityCheck = validateCity(input.city);
  if (!cityCheck.ok) {
    throw new GeminiServiceError('INVALID_INPUT', 'City is invalid.');
  }
  let validCoords: Coordinates | undefined;
  if (input.coordinates !== undefined) {
    const coordCheck = validateCoordinates(input.coordinates.lat, input.coordinates.lng);
    if (!coordCheck.ok) {
      throw new GeminiServiceError('INVALID_INPUT', 'Coordinates are invalid.');
    }
    validCoords = coordCheck.value;
  }

  const cacheKey = buildAqiCacheKey(cityCheck.value, input.language, validCoords);
  const cached = aqiCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const ai = client ?? createGeminiClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildAqiPrompt(cityCheck.value, input.language, validCoords),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_AQI,
        tools: [{ googleSearch: {} }],
        maxOutputTokens: MAX_OUTPUT_TOKENS_AQI,
      },
    });
  } catch (err) {
    throw new GeminiServiceError(
      'API_ERROR',
      err instanceof Error ? err.message : 'Gemini AQI lookup failed.',
    );
  }

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new GeminiServiceError('EMPTY_RESPONSE', 'Gemini returned an empty AQI response.');
  }

  const parsed = parseModelJson(rawText);
  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const extractedSources = rawChunks.map((chunk) => ({
    title: chunk.web?.title ?? chunk.web?.uri ?? '',
    url: chunk.web?.uri ?? '',
  }));

  const validated = validateAqiReading(
    {
      ...(typeof parsed === 'object' && parsed !== null ? parsed : {}),
      isManualFallback: false,
      sources: sanitizeSources(extractedSources),
    },
    cityCheck.value,
  );
  if (!validated) {
    throw new GeminiServiceError('MALFORMED_JSON', 'Model AQI JSON failed schema validation.');
  }

  aqiCache.set(cacheKey, validated);
  return validated;
}

/**
 * Generates a structured 3-tab clean-air plan using `gemini-2.5-flash` and `responseSchema`,
 * backed by a 30-minute TTL cache keyed by profile and AQI band.
 *
 * @param profile - Validated household and lifestyle profile.
 * @param aqi - Current CPCB AQI reading.
 * @param client - Optional injected Gemini client for testing.
 * @returns Validated `CompanionPlan` ready for rendering.
 */
export async function generateCompanionPlan(
  profile: UserProfile,
  aqi: AqiReading,
  client?: GeminiClientLike,
): Promise<CompanionPlan> {
  const profileCheck = validateUserProfile(profile);
  if (!profileCheck.ok) {
    throw new GeminiServiceError('INVALID_INPUT', 'User profile is invalid.');
  }
  const aqiCheck = validateAqiReading(aqi, profileCheck.value.city);
  if (!aqiCheck) {
    throw new GeminiServiceError('INVALID_INPUT', 'AQI reading is invalid.');
  }

  const cacheKey = buildPlanCacheKey(profileCheck.value, aqiCheck);
  const cached = planCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const ai = client ?? createGeminiClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildPlanPrompt(profileCheck.value, aqiCheck),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_PLAN,
        responseMimeType: 'application/json',
        responseSchema: COMPANION_PLAN_SCHEMA,
        maxOutputTokens: MAX_OUTPUT_TOKENS_PLAN,
      },
    });
  } catch (err) {
    throw new GeminiServiceError(
      'API_ERROR',
      err instanceof Error ? err.message : 'Gemini plan generation failed.',
    );
  }

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new GeminiServiceError('EMPTY_RESPONSE', 'Gemini returned an empty plan response.');
  }

  const parsed = parseModelJson(rawText);
  const plan = validateCompanionPlan(parsed);
  if (!plan) {
    throw new GeminiServiceError('MALFORMED_JSON', 'Model plan JSON failed schema validation.');
  }

  planCache.set(cacheKey, plan);
  return plan;
}

/**
 * Sends a contextual follow-up message to `gemini-2.5-flash` while enforcing air-quality scope
 * and sanitizing the plain-text response.
 *
 * @param input - Profile, current AQI, chat history, and latest user message.
 * @param client - Optional injected Gemini client for testing.
 * @returns Sanitized plain-text reply and off-topic refusal flag.
 */
export async function sendCompanionChat(
  input: SendChatInput,
  client?: GeminiClientLike,
): Promise<ChatReply> {
  const profileCheck = validateUserProfile(input.profile);
  const msgCheck = validateChatMessage(input.message);
  if (!profileCheck.ok || !msgCheck.ok) {
    throw new GeminiServiceError('INVALID_INPUT', 'Invalid chat request.');
  }
  const aqiCheck = validateAqiReading(input.aqi, profileCheck.value.city);
  if (!aqiCheck) {
    throw new GeminiServiceError('INVALID_INPUT', 'Invalid AQI context for chat.');
  }

  const ai = client ?? createGeminiClient();
  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildChatPrompt(profileCheck.value, aqiCheck, input.history, msgCheck.value),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_CHAT,
        maxOutputTokens: MAX_OUTPUT_TOKENS_CHAT,
      },
    });
  } catch (err) {
    throw new GeminiServiceError(
      'API_ERROR',
      err instanceof Error ? err.message : 'Gemini chat request failed.',
    );
  }

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new GeminiServiceError('EMPTY_RESPONSE', 'Gemini returned an empty chat response.');
  }

  const reply = sanitizeText(rawText, 1200);
  return {
    reply,
    isOffTopicRefusal: detectRefusal(reply),
  };
}
