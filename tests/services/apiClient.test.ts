import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAT_RATE_LIMIT_MAX } from '../../src/constants.ts';
import {
  ApiClientError,
  requestCompanionChat,
  requestCompanionPlan,
  requestLiveAqi,
  resetClientState,
} from '../../src/services/apiClient.ts';
import type { AqiReading, CompanionPlan, UserProfile } from '../../src/types/index.ts';

const sampleProfile: UserProfile = {
  city: 'Chennai',
  hasKids: false,
  hasElderly: true,
  hasAsthma: false,
  commuteMode: 'walk_cycle',
  outdoorActivity: 'light_errands',
  homeType: 'cross_ventilated',
  budget: 'zero_cost',
  language: 'en',
};

const sampleAqi: AqiReading = {
  city: 'Chennai',
  aqi: 82,
  pm25: 34,
  pm10: 68,
  dominantPollutant: 'PM10',
  outlook24h: 'Sea breeze disperses evening dust.',
  observedAt: '2026-11-29T09:00:00Z',
  isManualFallback: false,
  sources: [{ title: 'CPCB', url: 'https://cpcb.nic.in/' }],
};

const samplePlan: CompanionPlan = {
  summary: 'Satisfactory coastal air quality plan.',
  dailyRoutine: [
    {
      id: 'd1',
      title: 'Walk along shaded tree-lined streets',
      description: 'Avoid busy arterial junctions during rush hour.',
      timeframe: '7:00 AM',
      exposureReductionPct: 20,
      co2SavedKgPerWeek: 3.1,
      healthBenefit: 'Reduces roadside dust exposure',
      why: 'Vegetation buffers roadside PM10.',
    },
  ],
  indoorHacks: [
    {
      id: 'i1',
      title: 'Cross-ventilate mid-afternoon',
      description: 'Open opposite windows when sea breeze peaks.',
      timeframe: '2:00 PM',
      exposureReductionPct: 18,
      co2SavedKgPerWeek: 0.5,
      healthBenefit: 'Flushes indoor cooking particulates',
      why: 'Dilutes trapped indoor aerosols cleanly.',
    },
  ],
  sustainableSwaps: [
    {
      id: 's1',
      title: 'Switch to induction kettle/cooking',
      description: 'Minimize combustion heat indoors.',
      timeframe: 'Meals',
      exposureReductionPct: 22,
      co2SavedKgPerWeek: 4.0,
      healthBenefit: 'Cuts indoor NO2 spikes',
      why: 'Electric cooking removes indoor combustion fumes.',
    },
  ],
};

describe('apiClient', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetClientState();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('caches live AQI requests and validates server responses', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(sampleAqi),
    });

    const first = await requestLiveAqi('Chennai', 'en', { lat: 13.08, lng: 80.27 });
    const second = await requestLiveAqi('Chennai', 'en', { lat: 13.08, lng: 80.27 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);

    resetClientState();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ bad: true }),
    });
    await expect(requestLiveAqi('Delhi', 'en')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('handles network failures and HTTP errors cleanly', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Offline'));
    await expect(requestLiveAqi('Delhi', 'en')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Upstream unavailable' }),
    });
    await expect(requestLiveAqi('Delhi', 'en')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'Upstream unavailable',
    });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.reject(new Error('not json')),
    });
    await expect(requestLiveAqi('Delhi', 'en')).rejects.toBeInstanceOf(ApiClientError);
  });

  it('caches plans and enforces 1 plan per 10s rate limit for different inputs', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(samplePlan),
    });

    const plan1 = await requestCompanionPlan(sampleProfile, sampleAqi);
    const planCached = await requestCompanionPlan(sampleProfile, sampleAqi);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(plan1).toEqual(planCached);

    await expect(
      requestCompanionPlan({ ...sampleProfile, city: 'Madurai' }, sampleAqi),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });

    resetClientState();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ invalid: true }),
    });
    await expect(requestCompanionPlan(sampleProfile, sampleAqi)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('sends chat requests, validates replies, and enforces 10 chats per minute', async () => {
    for (let i = 0; i < CHAT_RATE_LIMIT_MAX; i += 1) {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ reply: `Reply ${String(i)}`, isOffTopicRefusal: false }),
      });
      const res = await requestCompanionChat(sampleProfile, sampleAqi, [], `Question ${String(i)}`);
      expect(res.reply).toBe(`Reply ${String(i)}`);
    }

    await expect(
      requestCompanionChat(sampleProfile, sampleAqi, [], 'One too many'),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' });

    resetClientState();
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(null),
    });
    await expect(requestCompanionChat(sampleProfile, sampleAqi, [], 'Test')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ reply: '   ' }),
    });
    await expect(requestCompanionChat(sampleProfile, sampleAqi, [], 'Test')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
