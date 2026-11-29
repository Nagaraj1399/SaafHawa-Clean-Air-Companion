import type {
  BUDGET_LEVELS,
  COMMUTE_MODES,
  HOME_TYPES,
  OUTDOOR_ACTIVITIES,
  SUPPORTED_LANGUAGES,
} from '../constants.ts';

/** Supported language codes: English (en), Tamil (ta), Hindi (hi). */
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

/** Allowed daily commute options. */
export type CommuteMode = (typeof COMMUTE_MODES)[number];

/** Allowed daily outdoor exposure levels. */
export type OutdoorActivity = (typeof OUTDOOR_ACTIVITIES)[number];

/** Allowed home architecture / ventilation profiles. */
export type HomeType = (typeof HOME_TYPES)[number];

/** Allowed household budget tiers for clean-air interventions. */
export type BudgetLevel = (typeof BUDGET_LEVELS)[number];

/** Six official Indian CPCB Air Quality Index severity bands. */
export type AqiBandId = 'good' | 'satisfactory' | 'moderate' | 'poor' | 'very_poor' | 'severe';

/** Icon identifiers paired with CPCB severity bands so state is never conveyed by color alone. */
export type AqiBandIcon = 'leaf' | 'check' | 'alert' | 'mask' | 'shield' | 'hazard';

/** Geographic coordinates in decimal degrees. */
export interface Coordinates {
  lat: number;
  lng: number;
}

/** Validated household and lifestyle profile submitted by the user. */
export interface UserProfile {
  city: string;
  coordinates?: Coordinates;
  hasKids: boolean;
  hasElderly: boolean;
  hasAsthma: boolean;
  commuteMode: CommuteMode;
  outdoorActivity: OutdoorActivity;
  homeType: HomeType;
  budget: BudgetLevel;
  language: LanguageCode;
}

/** Verified HTTPS citation source returned by Google Search grounding. */
export interface GroundingSource {
  title: string;
  url: string;
}

/** Live or manually entered air-quality reading for a location. */
export interface AqiReading {
  city: string;
  aqi: number;
  pm25: number;
  pm10: number;
  dominantPollutant: string;
  outlook24h: string;
  observedAt: string;
  isManualFallback: boolean;
  sources: GroundingSource[];
}

/** Actionable recommendation item paired with quantitative and health impact explanations. */
export interface ActionItem {
  id: string;
  title: string;
  description: string;
  timeframe: string;
  exposureReductionPct: number;
  co2SavedKgPerWeek: number;
  healthBenefit: string;
  why: string;
}

/** Three structured tabs of the personalised clean-air companion plan. */
export type PlanCategory = 'dailyRoutine' | 'indoorHacks' | 'sustainableSwaps';

/** Structured JSON plan returned by Gemini and validated before rendering. */
export interface CompanionPlan {
  summary: string;
  dailyRoutine: ActionItem[];
  indoorHacks: ActionItem[];
  sustainableSwaps: ActionItem[];
}

/** Impact metrics aggregated for one plan category. */
export interface CategoryImpact {
  exposurePct: number;
  co2Kg: number;
  count: number;
}

/** Total weekly impact metrics computed across all plan categories. */
export interface WeeklyImpactSummary {
  combinedExposureReductionPct: number;
  totalCo2SavedKgPerWeek: number;
  totalActions: number;
  byCategory: Record<PlanCategory, CategoryImpact>;
}

/** Follow-up conversation turn displayed in the accessible chat log. */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isOffTopicRefusal?: boolean;
}

/** Validation error keys mapped to localized UI error strings. */
export type ValidationErrorKey =
  | 'city_required'
  | 'city_too_long'
  | 'city_invalid'
  | 'coordinates_invalid'
  | 'aqi_invalid'
  | 'chat_required'
  | 'chat_too_long'
  | 'profile_invalid';

/** Discriminated validation result type. */
export type ValidationResult<T> =
  { ok: true; value: T } | { ok: false; errorKey: ValidationErrorKey };

/** Visual and semantic metadata for a CPCB AQI band. */
export interface AqiBandMeta {
  id: AqiBandId;
  min: number;
  max: number;
  icon: AqiBandIcon;
  badgeClass: string;
  surfaceClass: string;
  borderClass: string;
}
