/** Application brand name displayed in header and metadata. */
export const APP_NAME = 'SaafHawa';

/** Gemini model identifier used for Search-grounded AQI, structured plans, and chat. */
export const GEMINI_MODEL = 'gemini-2.5-flash';

/** User-Agent header value required for server-side Gemini telemetry. */
export const GEMINI_USER_AGENT = 'aistudio-build';

/** Maximum output tokens for AQI lookup responses. */
export const MAX_OUTPUT_TOKENS_AQI = 1024;

/** Maximum output tokens for structured personalised plan responses. */
export const MAX_OUTPUT_TOKENS_PLAN = 2048;

/** Maximum output tokens for follow-up chat responses. */
export const MAX_OUTPUT_TOKENS_CHAT = 768;

/** Maximum allowed character length for city input. */
export const CITY_MAX_LENGTH = 80;

/** Maximum allowed character length for follow-up chat messages. */
export const CHAT_MAX_LENGTH = 500;

/** Maximum allowed character length for action text fields from model output. */
export const MODEL_TEXT_MAX_LENGTH = 600;

/** Maximum allowed number of grounding source links per AQI response. */
export const MAX_SOURCES = 6;

/** Maximum number of recent chat turns preserved in follow-up context. */
export const MAX_CHAT_HISTORY = 12;

/** Minimum valid latitude in decimal degrees. */
export const MIN_LATITUDE = -90;

/** Maximum valid latitude in decimal degrees. */
export const MAX_LATITUDE = 90;

/** Minimum valid longitude in decimal degrees. */
export const MIN_LONGITUDE = -180;

/** Maximum valid longitude in decimal degrees. */
export const MAX_LONGITUDE = 180;

/** Minimum valid CPCB AQI index value. */
export const MIN_AQI = 0;

/** Maximum valid CPCB AQI index value for manual fallback entry. */
export const MAX_AQI = 999;

/** Maximum valid PM2.5 / PM10 reading in ug/m3. */
export const MAX_PARTICULATE = 2000;

/** Maximum exposure reduction percentage for a single action item. */
export const MAX_ACTION_EXPOSURE_PCT = 100;

/** Maximum combined exposure reduction percentage across an action plan. */
export const MAX_COMBINED_EXPOSURE_PCT = 95;

/** Maximum weekly CO2 saved in kg for a single action item. */
export const MAX_ACTION_CO2_KG = 500;

/** Time-to-live for cached AQI lookups (15 minutes in milliseconds). */
export const AQI_CACHE_TTL_MS = 15 * 60 * 1000;

/** Time-to-live for cached personalised plans (30 minutes in milliseconds). */
export const PLAN_CACHE_TTL_MS = 30 * 60 * 1000;

/** Debounce delay in milliseconds for city validation and search triggers. */
export const DEBOUNCE_DELAY_MS = 300;

/** Rate-limit window for plan generation (10 seconds in milliseconds). */
export const PLAN_RATE_LIMIT_WINDOW_MS = 10 * 1000;

/** Maximum plan requests allowed per rate-limit window. */
export const PLAN_RATE_LIMIT_MAX = 1;

/** Rate-limit window for chat messages (60 seconds in milliseconds). */
export const CHAT_RATE_LIMIT_WINDOW_MS = 60 * 1000;

/** Maximum chat messages allowed per rate-limit window. */
export const CHAT_RATE_LIMIT_MAX = 10;

/** Server listen port. */
export const SERVER_PORT = 3000;

/** Maximum HTTP JSON body size accepted by the Express server. */
export const MAX_JSON_BODY_SIZE = '10kb';

/** Strict Content-Security-Policy header emitted by the server. */
export const SERVER_CSP_HEADER =
  "default-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'";

/** Permissions-Policy header limiting sensitive browser APIs. */
export const SERVER_PERMISSIONS_POLICY = 'geolocation=(self), camera=(), microphone=()';

/** Long-lived immutable cache header for hashed static build assets. */
export const STATIC_CACHE_CONTROL = 'public, max-age=31536000, immutable';

/** Revalidating cache header for HTML entry points. */
export const INDEX_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';

/** CPCB AQI upper bound for the Good band (0-50). */
export const CPCB_GOOD_MAX = 50;

/** CPCB AQI upper bound for the Satisfactory band (51-100). */
export const CPCB_SATISFACTORY_MAX = 100;

/** CPCB AQI upper bound for the Moderate band (101-200). */
export const CPCB_MODERATE_MAX = 200;

/** CPCB AQI upper bound for the Poor band (201-300). */
export const CPCB_POOR_MAX = 300;

/** CPCB AQI upper bound for the Very Poor band (301-400). */
export const CPCB_VERY_POOR_MAX = 400;

/** Supported UI and assistant output languages. */
export const SUPPORTED_LANGUAGES = ['en', 'ta', 'hi'] as const;

/** Allowed commute mode selections. */
export const COMMUTE_MODES = [
  'walk_cycle',
  'public_transit',
  'two_wheeler',
  'carpool_ev',
  'private_car',
  'work_from_home',
] as const;

/** Allowed outdoor activity selections. */
export const OUTDOOR_ACTIVITIES = [
  'none',
  'light_errands',
  'school_drop',
  'outdoor_exercise',
  'outdoor_work',
] as const;

/** Allowed residential home type selections. */
export const HOME_TYPES = [
  'apartment_closed',
  'independent_house',
  'cross_ventilated',
  'shared_hostel',
] as const;

/** Allowed household budget selections. */
export const BUDGET_LEVELS = ['zero_cost', 'low_budget', 'moderate'] as const;

/** Default city pre-filled for first-time visitors. */
export const DEFAULT_CITY = 'New Delhi';

/** Decimal precision multiplier for rounding kg values to 1 decimal place. */
export const DECIMAL_TENTHS_FACTOR = 10;

/** Geolocation timeout in milliseconds. */
export const GEOLOCATION_TIMEOUT_MS = 10000;

/** Maximum age for cached browser geolocation in milliseconds. */
export const GEOLOCATION_MAX_AGE_MS = 300000;

/** SVG chart dimensions for accessible weekly impact visualization. */
export const IMPACT_CHART_WIDTH = 520;
export const IMPACT_CHART_BAR_HEIGHT = 28;
export const IMPACT_CHART_ROW_GAP = 18;
export const IMPACT_CHART_LABEL_WIDTH = 148;
export const IMPACT_CHART_RIGHT_PAD = 72;
