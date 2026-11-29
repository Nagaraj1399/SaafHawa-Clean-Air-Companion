import { describe, expect, it } from 'vitest';
import { CHAT_MAX_LENGTH, CITY_MAX_LENGTH } from '../../src/constants.ts';
import {
  validateAqiReading,
  validateChatMessage,
  validateCity,
  validateCompanionPlan,
  validateCoordinates,
  validateManualAqi,
  validateUserProfile,
} from '../../src/lib/validation.ts';

const validProfile = {
  city: 'Chennai',
  hasKids: true,
  hasElderly: false,
  hasAsthma: true,
  commuteMode: 'public_transit',
  outdoorActivity: 'school_drop',
  homeType: 'apartment_closed',
  budget: 'low_budget',
  language: 'ta',
} as const;

const validAction = {
  id: 'act-1',
  title: 'Wear N95 outdoors',
  description: 'Fit-check mask before leaving home.',
  timeframe: 'Morning commute',
  exposureReductionPct: 45,
  co2SavedKgPerWeek: 1.5,
  healthBenefit: 'Reduces PM2.5 inhalation',
  why: 'Filters 95% of fine particulates',
};

describe('validation utilities', () => {
  it('validates city names including Tamil unicode and rejects invalid/over-long values', () => {
    expect(validateCity('  New Delhi  ')).toEqual({ ok: true, value: 'New Delhi' });
    expect(validateCity('சென்னை')).toEqual({ ok: true, value: 'சென்னை' });
    expect(validateCity('')).toEqual({ ok: false, errorKey: 'city_required' });
    expect(validateCity('   ')).toEqual({ ok: false, errorKey: 'city_required' });
    expect(validateCity(null)).toEqual({ ok: false, errorKey: 'city_invalid' });
    expect(validateCity(undefined)).toEqual({ ok: false, errorKey: 'city_invalid' });
    expect(validateCity('a'.repeat(CITY_MAX_LENGTH + 1))).toEqual({
      ok: false,
      errorKey: 'city_too_long',
    });
  });

  it('validates coordinate boundaries and rejects NaN or non-numbers', () => {
    expect(validateCoordinates(28.61391, 77.20902)).toEqual({
      ok: true,
      value: { lat: 28.6139, lng: 77.209 },
    });
    expect(validateCoordinates(-90, 180)).toEqual({ ok: true, value: { lat: -90, lng: 180 } });
    expect(validateCoordinates('28', 77)).toEqual({ ok: false, errorKey: 'coordinates_invalid' });
    expect(validateCoordinates(Number.NaN, 77)).toEqual({
      ok: false,
      errorKey: 'coordinates_invalid',
    });
    expect(validateCoordinates(91, 0)).toEqual({ ok: false, errorKey: 'coordinates_invalid' });
    expect(validateCoordinates(-91, 0)).toEqual({ ok: false, errorKey: 'coordinates_invalid' });
    expect(validateCoordinates(0, 181)).toEqual({ ok: false, errorKey: 'coordinates_invalid' });
    expect(validateCoordinates(0, -181)).toEqual({ ok: false, errorKey: 'coordinates_invalid' });
  });

  it('validates manual AQI values across boundaries', () => {
    expect(validateManualAqi(0)).toEqual({ ok: true, value: 0 });
    expect(validateManualAqi('320.4')).toEqual({ ok: true, value: 320 });
    expect(validateManualAqi(999)).toEqual({ ok: true, value: 999 });
    expect(validateManualAqi(-1)).toEqual({ ok: false, errorKey: 'aqi_invalid' });
    expect(validateManualAqi(1000)).toEqual({ ok: false, errorKey: 'aqi_invalid' });
    expect(validateManualAqi(Number.NaN)).toEqual({ ok: false, errorKey: 'aqi_invalid' });
    expect(validateManualAqi(null)).toEqual({ ok: false, errorKey: 'aqi_invalid' });
  });

  it('validates chat messages for empty, non-string, and max length + 1', () => {
    expect(validateChatMessage('  Which mask fits kids?  ')).toEqual({
      ok: true,
      value: 'Which mask fits kids?',
    });
    expect(validateChatMessage(null)).toEqual({ ok: false, errorKey: 'chat_required' });
    expect(validateChatMessage('')).toEqual({ ok: false, errorKey: 'chat_required' });
    expect(validateChatMessage('x'.repeat(CHAT_MAX_LENGTH + 1))).toEqual({
      ok: false,
      errorKey: 'chat_too_long',
    });
  });

  it('validates complete user profiles with allow-lists and optional coordinates', () => {
    expect(validateUserProfile(validProfile).ok).toBe(true);
    expect(
      validateUserProfile({ ...validProfile, coordinates: { lat: 13.08, lng: 80.27 } }).ok,
    ).toBe(true);
    expect(validateUserProfile(null)).toEqual({ ok: false, errorKey: 'profile_invalid' });
    expect(validateUserProfile([])).toEqual({ ok: false, errorKey: 'profile_invalid' });
    expect(validateUserProfile({ ...validProfile, city: '' })).toEqual({
      ok: false,
      errorKey: 'city_required',
    });
    expect(validateUserProfile({ ...validProfile, commuteMode: 'rocket' })).toEqual({
      ok: false,
      errorKey: 'profile_invalid',
    });
    expect(validateUserProfile({ ...validProfile, coordinates: 'bad' })).toEqual({
      ok: false,
      errorKey: 'coordinates_invalid',
    });
    expect(validateUserProfile({ ...validProfile, coordinates: { lat: 95, lng: 10 } })).toEqual({
      ok: false,
      errorKey: 'coordinates_invalid',
    });
  });

  it('validates AQI JSON payloads and rejects malformed records', () => {
    expect(validateAqiReading(null, 'Delhi')).toBeNull();
    expect(validateAqiReading({ aqi: -5, pm25: 10, pm10: 20 }, 'Delhi')).toBeNull();
    expect(validateAqiReading({ aqi: 'bad', pm25: 10, pm10: 20 }, 'Delhi')).toBeNull();
    expect(
      validateAqiReading(
        { aqi: 210, pm25: 120, pm10: 190, dominantPollutant: '', outlook24h: 'Hazy' },
        'Delhi',
      ),
    ).toBeNull();
    expect(
      validateAqiReading(
        { aqi: 210, pm25: 120, pm10: 190, dominantPollutant: 123, outlook24h: 456 },
        'Delhi',
      ),
    ).toBeNull();

    const parsed = validateAqiReading(
      {
        city: '',
        aqi: 250,
        pm25: 140.44,
        pm10: 210,
        dominantPollutant: 'PM2.5',
        outlook24h: 'Winter inversion expected.',
        sources: [
          { title: 'Bad', url: 'javascript:alert(1)' },
          { title: 'CPCB', url: 'https://cpcb.nic.in' },
        ],
      },
      'New Delhi',
    );
    expect(parsed?.city).toBe('New Delhi');
    expect(parsed?.pm25).toBe(140.4);
    expect(parsed?.sources).toEqual([{ title: 'CPCB', url: 'https://cpcb.nic.in/' }]);
  });

  it('validates CompanionPlan JSON strictly against schema bounds', () => {
    expect(validateCompanionPlan(null)).toBeNull();
    expect(
      validateCompanionPlan({
        summary: '',
        dailyRoutine: [validAction],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();
    expect(
      validateCompanionPlan({
        summary: 'Plan summary',
        dailyRoutine: [],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();
    expect(
      validateCompanionPlan({
        summary: 'Plan summary',
        dailyRoutine: [null],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();
    expect(
      validateCompanionPlan({
        summary: 'Plan summary',
        dailyRoutine: [{ ...validAction, exposureReductionPct: 120 }],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();
    expect(
      validateCompanionPlan({
        summary: 'Plan summary',
        dailyRoutine: [{ ...validAction, title: 42 }],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();
    expect(
      validateCompanionPlan({
        summary: 'Plan summary',
        dailyRoutine: [
          {
            ...validAction,
            description: 1,
            timeframe: 2,
            healthBenefit: 3,
            why: 4,
          },
        ],
        indoorHacks: [validAction],
        sustainableSwaps: [validAction],
      }),
    ).toBeNull();

    const validNoId = { ...validAction, id: '' };
    const plan = validateCompanionPlan({
      summary: 'Tailored winter smog plan.',
      dailyRoutine: [validNoId],
      indoorHacks: [validAction],
      sustainableSwaps: [validAction],
    });
    expect(plan?.dailyRoutine[0]?.id).toBe('dailyRoutine-1');
  });
});
