import {
  BUDGET_LEVELS,
  CHAT_MAX_LENGTH,
  CITY_MAX_LENGTH,
  COMMUTE_MODES,
  HOME_TYPES,
  MAX_ACTION_CO2_KG,
  MAX_ACTION_EXPOSURE_PCT,
  MAX_AQI,
  MAX_LATITUDE,
  MAX_LONGITUDE,
  MAX_PARTICULATE,
  MIN_AQI,
  MIN_LATITUDE,
  MIN_LONGITUDE,
  MODEL_TEXT_MAX_LENGTH,
  OUTDOOR_ACTIVITIES,
  SUPPORTED_LANGUAGES,
} from '../constants.ts';
import { sanitizeSources, sanitizeText, stripControlChars } from './sanitize.ts';
import type {
  ActionItem,
  AqiReading,
  CompanionPlan,
  Coordinates,
  PlanCategory,
  UserProfile,
  ValidationResult,
} from '../types/index.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInEnum<T extends readonly string[]>(value: unknown, allowList: T): value is T[number] {
  return typeof value === 'string' && allowList.includes(value);
}

/**
 * Validates and sanitizes a user-entered city string.
 *
 * @param rawCity - Candidate city string.
 * @returns Validation result containing sanitized city or localized error key.
 */
export function validateCity(rawCity: unknown): ValidationResult<string> {
  if (typeof rawCity !== 'string') {
    return { ok: false, errorKey: 'city_invalid' };
  }
  const cleaned = stripControlChars(rawCity);
  if (cleaned.length === 0) {
    return { ok: false, errorKey: 'city_required' };
  }
  if (cleaned.length > CITY_MAX_LENGTH) {
    return { ok: false, errorKey: 'city_too_long' };
  }
  return { ok: true, value: cleaned };
}

/**
 * Validates latitude and longitude decimal degree bounds.
 *
 * @param rawLat - Latitude value in `[-90, 90]`.
 * @param rawLng - Longitude value in `[-180, 180]`.
 * @returns Validation result containing rounded coordinates or error key.
 */
export function validateCoordinates(
  rawLat: unknown,
  rawLng: unknown,
): ValidationResult<Coordinates> {
  if (typeof rawLat !== 'number' || typeof rawLng !== 'number') {
    return { ok: false, errorKey: 'coordinates_invalid' };
  }
  if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng)) {
    return { ok: false, errorKey: 'coordinates_invalid' };
  }
  if (rawLat < MIN_LATITUDE || rawLat > MAX_LATITUDE) {
    return { ok: false, errorKey: 'coordinates_invalid' };
  }
  if (rawLng < MIN_LONGITUDE || rawLng > MAX_LONGITUDE) {
    return { ok: false, errorKey: 'coordinates_invalid' };
  }
  return {
    ok: true,
    value: {
      lat: Number(rawLat.toFixed(4)),
      lng: Number(rawLng.toFixed(4)),
    },
  };
}

/**
 * Validates a manual CPCB AQI fallback number (`0` through `999`).
 *
 * @param rawAqi - Candidate manual AQI value (number or numeric string).
 * @returns Validation result with rounded integer AQI or error key.
 */
export function validateManualAqi(rawAqi: unknown): ValidationResult<number> {
  const numeric = typeof rawAqi === 'string' ? Number(rawAqi.trim()) : rawAqi;
  if (typeof numeric !== 'number' || !Number.isFinite(numeric)) {
    return { ok: false, errorKey: 'aqi_invalid' };
  }
  if (numeric < MIN_AQI || numeric > MAX_AQI) {
    return { ok: false, errorKey: 'aqi_invalid' };
  }
  return { ok: true, value: Math.round(numeric) };
}

/**
 * Validates and sanitizes a follow-up chat prompt (`1` to `500` characters).
 *
 * @param rawMessage - Candidate user message.
 * @returns Validation result with sanitized prompt or localized error key.
 */
export function validateChatMessage(rawMessage: unknown): ValidationResult<string> {
  if (typeof rawMessage !== 'string') {
    return { ok: false, errorKey: 'chat_required' };
  }
  const cleaned = stripControlChars(rawMessage);
  if (cleaned.length === 0) {
    return { ok: false, errorKey: 'chat_required' };
  }
  if (cleaned.length > CHAT_MAX_LENGTH) {
    return { ok: false, errorKey: 'chat_too_long' };
  }
  return { ok: true, value: cleaned };
}

function validateOptionalCoordinates(
  rawCoords: unknown,
): ValidationResult<Coordinates | undefined> {
  if (rawCoords === undefined) {
    return { ok: true, value: undefined };
  }
  if (!isRecord(rawCoords)) {
    return { ok: false, errorKey: 'coordinates_invalid' };
  }
  return validateCoordinates(rawCoords.lat, rawCoords.lng);
}

/**
 * Validates a complete household and lifestyle profile against strict allow-lists.
 *
 * @param raw - Untrusted profile payload.
 * @returns Validation result containing a fully typed `UserProfile` or error key.
 */
export function validateUserProfile(raw: unknown): ValidationResult<UserProfile> {
  if (!isRecord(raw)) {
    return { ok: false, errorKey: 'profile_invalid' };
  }
  const cityCheck = validateCity(raw.city);
  if (!cityCheck.ok) {
    return cityCheck;
  }
  if (
    typeof raw.hasKids !== 'boolean' ||
    typeof raw.hasElderly !== 'boolean' ||
    typeof raw.hasAsthma !== 'boolean' ||
    !isInEnum(raw.commuteMode, COMMUTE_MODES) ||
    !isInEnum(raw.outdoorActivity, OUTDOOR_ACTIVITIES) ||
    !isInEnum(raw.homeType, HOME_TYPES) ||
    !isInEnum(raw.budget, BUDGET_LEVELS) ||
    !isInEnum(raw.language, SUPPORTED_LANGUAGES)
  ) {
    return { ok: false, errorKey: 'profile_invalid' };
  }
  const coordsCheck = validateOptionalCoordinates(raw.coordinates);
  if (!coordsCheck.ok) {
    return coordsCheck;
  }
  return {
    ok: true,
    value: {
      city: cityCheck.value,
      hasKids: raw.hasKids,
      hasElderly: raw.hasElderly,
      hasAsthma: raw.hasAsthma,
      commuteMode: raw.commuteMode,
      outdoorActivity: raw.outdoorActivity,
      homeType: raw.homeType,
      budget: raw.budget,
      language: raw.language,
      ...(coordsCheck.value ? { coordinates: coordsCheck.value } : {}),
    },
  };
}

function clampBoundedNumber(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  if (value < min || value > max) {
    return null;
  }
  return Math.round(value * 10) / 10;
}

/**
 * Validates and sanitizes an untrusted AQI JSON payload returned by the model.
 *
 * @param raw - Parsed JSON value from model output.
 * @param fallbackCity - Validated city name if omitted or normalized.
 * @returns Validated `AqiReading` or `null` if malformed.
 */
export function validateAqiReading(raw: unknown, fallbackCity: string): AqiReading | null {
  if (!isRecord(raw)) {
    return null;
  }
  const aqi = clampBoundedNumber(raw.aqi, MIN_AQI, MAX_AQI);
  const pm25 = clampBoundedNumber(raw.pm25, MIN_AQI, MAX_PARTICULATE);
  const pm10 = clampBoundedNumber(raw.pm10, MIN_AQI, MAX_PARTICULATE);
  if (aqi === null || pm25 === null || pm10 === null) {
    return null;
  }
  const dominantPollutant =
    typeof raw.dominantPollutant === 'string' ? sanitizeText(raw.dominantPollutant, 40) : '';
  const outlook24h =
    typeof raw.outlook24h === 'string' ? sanitizeText(raw.outlook24h, MODEL_TEXT_MAX_LENGTH) : '';
  if (!dominantPollutant || !outlook24h) {
    return null;
  }
  const city =
    typeof raw.city === 'string' && sanitizeText(raw.city, CITY_MAX_LENGTH)
      ? sanitizeText(raw.city, CITY_MAX_LENGTH)
      : fallbackCity;
  const observedAt =
    typeof raw.observedAt === 'string' && sanitizeText(raw.observedAt, 80)
      ? sanitizeText(raw.observedAt, 80)
      : new Date().toISOString();
  return {
    city,
    aqi: Math.round(aqi),
    pm25,
    pm10,
    dominantPollutant,
    outlook24h,
    observedAt,
    isManualFallback: Boolean(raw.isManualFallback),
    sources: sanitizeSources(raw.sources),
  };
}

function readSanitizedField(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? sanitizeText(value, maxLen) : '';
}

function parseActionItem(raw: unknown, category: PlanCategory, index: number): ActionItem | null {
  if (!isRecord(raw)) {
    return null;
  }
  const title = readSanitizedField(raw.title, 120);
  const description = readSanitizedField(raw.description, MODEL_TEXT_MAX_LENGTH);
  const timeframe = readSanitizedField(raw.timeframe, 80);
  const healthBenefit = readSanitizedField(raw.healthBenefit, MODEL_TEXT_MAX_LENGTH);
  const why = readSanitizedField(raw.why, MODEL_TEXT_MAX_LENGTH);
  const exposureReductionPct = clampBoundedNumber(
    raw.exposureReductionPct,
    0,
    MAX_ACTION_EXPOSURE_PCT,
  );
  const co2SavedKgPerWeek = clampBoundedNumber(raw.co2SavedKgPerWeek, 0, MAX_ACTION_CO2_KG);

  if (
    !title ||
    !description ||
    !timeframe ||
    !healthBenefit ||
    !why ||
    exposureReductionPct === null ||
    co2SavedKgPerWeek === null
  ) {
    return null;
  }
  const rawId = readSanitizedField(raw.id, 40);
  return {
    id: rawId || `${category}-${String(index + 1)}`,
    title,
    description,
    timeframe,
    exposureReductionPct,
    co2SavedKgPerWeek,
    healthBenefit,
    why,
  };
}

function parseActionList(rawList: unknown, category: PlanCategory): ActionItem[] | null {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return null;
  }
  const parsed: ActionItem[] = [];
  for (let i = 0; i < rawList.length; i += 1) {
    const item = parseActionItem(rawList[i], category, i);
    if (!item) {
      return null;
    }
    parsed.push(item);
  }
  return parsed;
}

/**
 * Validates and sanitizes a structured JSON companion plan returned by Gemini.
 *
 * @param raw - Untrusted parsed JSON payload.
 * @returns Validated `CompanionPlan` or `null` if any field violates the schema.
 */
export function validateCompanionPlan(raw: unknown): CompanionPlan | null {
  if (!isRecord(raw)) {
    return null;
  }
  const summary =
    typeof raw.summary === 'string' ? sanitizeText(raw.summary, MODEL_TEXT_MAX_LENGTH) : '';
  const dailyRoutine = parseActionList(raw.dailyRoutine, 'dailyRoutine');
  const indoorHacks = parseActionList(raw.indoorHacks, 'indoorHacks');
  const sustainableSwaps = parseActionList(raw.sustainableSwaps, 'sustainableSwaps');
  if (!summary || !dailyRoutine || !indoorHacks || !sustainableSwaps) {
    return null;
  }
  return {
    summary,
    dailyRoutine,
    indoorHacks,
    sustainableSwaps,
  };
}
