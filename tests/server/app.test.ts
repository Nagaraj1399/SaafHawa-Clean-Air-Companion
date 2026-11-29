// @vitest-environment node
import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHAT_RATE_LIMIT_MAX,
  INDEX_CACHE_CONTROL,
  SERVER_CSP_HEADER,
  SERVER_PERMISSIONS_POLICY,
  STATIC_CACHE_CONTROL,
} from '../../src/constants.ts';
import type { AqiReading, CompanionPlan, UserProfile } from '../../src/types/index.ts';

const mockFetchLiveAqi = vi.fn<(...args: unknown[]) => Promise<AqiReading>>();
const mockGenerateCompanionPlan = vi.fn<(...args: unknown[]) => Promise<CompanionPlan>>();
const mockSendCompanionChat =
  vi.fn<(...args: unknown[]) => Promise<{ reply: string; isOffTopicRefusal: boolean }>>();

vi.mock('../../src/services/geminiService.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/services/geminiService.ts')>();
  return {
    ...actual,
    fetchLiveAqi: (...args: unknown[]): Promise<AqiReading> => mockFetchLiveAqi(...args),
    generateCompanionPlan: (...args: unknown[]): Promise<CompanionPlan> =>
      mockGenerateCompanionPlan(...args),
    sendCompanionChat: (
      ...args: unknown[]
    ): Promise<{ reply: string; isOffTopicRefusal: boolean }> => mockSendCompanionChat(...args),
  };
});

import { createApp, resetServerRateLimiters } from '../../src/server/app.ts';
import { GeminiServiceError } from '../../src/services/geminiService.ts';

const validProfile: UserProfile = {
  city: 'New Delhi',
  hasKids: true,
  hasElderly: false,
  hasAsthma: false,
  commuteMode: 'public_transit',
  outdoorActivity: 'school_drop',
  homeType: 'apartment_closed',
  budget: 'low_budget',
  language: 'en',
};

const validAqi: AqiReading = {
  city: 'New Delhi',
  aqi: 290,
  pm25: 170,
  pm10: 250,
  dominantPollutant: 'PM2.5',
  outlook24h: 'Stagnant winter boundary layer expected through morning.',
  observedAt: '2026-01-15T06:00:00Z',
  isManualFallback: false,
  sources: [{ title: 'CPCB', url: 'https://cpcb.nic.in' }],
};

const validPlan: CompanionPlan = {
  summary: 'Shift morning travel later and seal window gaps.',
  dailyRoutine: [
    {
      id: 'd1',
      title: 'Delay walk',
      description: 'Exercise after 10:30 AM.',
      timeframe: 'Morning',
      exposureReductionPct: 24,
      co2SavedKgPerWeek: 0,
      healthBenefit: 'Lower inhaled PM2.5.',
      why: 'Inversion breaks mid-morning.',
    },
  ],
  indoorHacks: [
    {
      id: 'i1',
      title: 'Wet mop floors',
      description: 'Capture settled soot daily.',
      timeframe: 'Daily',
      exposureReductionPct: 16,
      co2SavedKgPerWeek: 0.4,
      healthBenefit: 'Stops dust resuspension.',
      why: 'Reduces indoor PM10 spikes.',
    },
  ],
  sustainableSwaps: [
    {
      id: 's1',
      title: 'Metro commute',
      description: 'Take electric metro rail.',
      timeframe: 'Weekdays',
      exposureReductionPct: 20,
      co2SavedKgPerWeek: 9.5,
      healthBenefit: 'Cuts roadside exhaust inhalation.',
      why: 'Zero tailpipe emissions per rider.',
    },
  ],
};

describe('Express server app', () => {
  beforeEach(() => {
    resetServerRateLimiters();
    mockFetchLiveAqi.mockReset();
    mockGenerateCompanionPlan.mockReset();
    mockSendCompanionChat.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('responds 200 on GET /api/health with strict security headers and no x-powered-by', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toBe(SERVER_CSP_HEADER);
    expect(res.headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
    expect(res.headers['permissions-policy']).toBe(SERVER_PERMISSIONS_POLICY);
    expect(res.headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('handles /api/aqi success (with and without coordinates) and validation errors', async () => {
    const app = createApp();
    mockFetchLiveAqi.mockResolvedValue(validAqi);

    const okPlain = await request(app)
      .post('/api/aqi')
      .send({ city: 'Chennai', language: 'ta', coordinates: null });
    expect(okPlain.status).toBe(200);
    expect(mockFetchLiveAqi).toHaveBeenCalledWith({
      city: 'Chennai',
      language: 'ta',
      coordinates: undefined,
    });

    const okCoords = await request(app)
      .post('/api/aqi')
      .send({ city: 'New Delhi', language: 'fr', coordinates: { lat: 28.6139, lng: 77.209 } });
    expect(okCoords.status).toBe(200);
    expect(mockFetchLiveAqi).toHaveBeenLastCalledWith({
      city: 'New Delhi',
      language: 'en',
      coordinates: { lat: 28.6139, lng: 77.209 },
    });

    const badCity = await request(app).post('/api/aqi').send({ city: '   ' });
    expect(badCity.status).toBe(400);

    const badCoords = await request(app)
      .post('/api/aqi')
      .send({ city: 'Delhi', coordinates: { lat: 999, lng: 77 } });
    expect(badCoords.status).toBe(400);
  });

  it('handles /api/plan success, validation 400s, and rate limiting 429', async () => {
    const app = createApp();
    mockGenerateCompanionPlan.mockResolvedValue(validPlan);

    const ok = await request(app).post('/api/plan').send({ profile: validProfile, aqi: validAqi });
    expect(ok.status).toBe(200);
    expect(ok.body.summary).toBe(validPlan.summary);

    const limited = await request(app)
      .post('/api/plan')
      .send({ profile: validProfile, aqi: validAqi });
    expect(limited.status).toBe(429);

    resetServerRateLimiters();
    const badProfile = await request(app)
      .post('/api/plan')
      .send({ profile: { city: '' }, aqi: validAqi });
    expect(badProfile.status).toBe(400);

    resetServerRateLimiters();
    const badAqi = await request(app)
      .post('/api/plan')
      .send({ profile: validProfile, aqi: { aqi: -5 } });
    expect(badAqi.status).toBe(400);
  });

  it('handles /api/chat success, history filtering, validation 400s, and 429 limit', async () => {
    const app = createApp();
    mockSendCompanionChat.mockResolvedValue({
      reply: 'Use N95 indoors when PM2.5 spikes.',
      isOffTopicRefusal: false,
    });

    const ok = await request(app)
      .post('/api/chat')
      .send({
        profile: validProfile,
        aqi: validAqi,
        history: [
          null,
          'bad-entry',
          { id: '1', role: 'system', text: 'skip', timestamp: 't' },
          {
            id: '2',
            role: 'user',
            text: 'Should schools close?',
            timestamp: '2026-01-15T06:05:00Z',
          },
        ],
        message: 'What filter works best?',
      });
    expect(ok.status).toBe(200);
    expect(mockSendCompanionChat).toHaveBeenCalledWith(
      expect.objectContaining({
        history: [
          {
            id: '2',
            role: 'user',
            text: 'Should schools close?',
            timestamp: '2026-01-15T06:05:00Z',
            isOffTopicRefusal: false,
          },
        ],
      }),
    );

    const noArrayHistory = await request(app).post('/api/chat').send({
      profile: validProfile,
      aqi: validAqi,
      history: 'not-an-array',
      message: 'Ventilation time?',
    });
    expect(noArrayHistory.status).toBe(200);

    const badMsg = await request(app)
      .post('/api/chat')
      .send({ profile: validProfile, aqi: validAqi, history: [], message: '' });
    expect(badMsg.status).toBe(400);

    const badAqi = await request(app)
      .post('/api/chat')
      .send({ profile: validProfile, aqi: null, history: [], message: 'Hello?' });
    expect(badAqi.status).toBe(400);

    resetServerRateLimiters();
    for (let i = 0; i < CHAT_RATE_LIMIT_MAX; i += 1) {
      const r = await request(app)
        .post('/api/chat')
        .send({
          profile: validProfile,
          aqi: validAqi,
          history: [],
          message: `Question ${String(i)}`,
        });
      expect(r.status).toBe(200);
    }
    const overLimit = await request(app)
      .post('/api/chat')
      .send({ profile: validProfile, aqi: validAqi, history: [], message: 'One too many' });
    expect(overLimit.status).toBe(429);
  });

  it('maps GeminiServiceError codes, unexpected 500s without stack traces, 404, 400 JSON, and 413 payload limits', async () => {
    const app = createApp();

    mockFetchLiveAqi.mockRejectedValueOnce(new GeminiServiceError('INVALID_INPUT', 'City invalid'));
    expect((await request(app).post('/api/aqi').send({ city: 'Delhi' })).status).toBe(400);

    mockFetchLiveAqi.mockRejectedValueOnce(new GeminiServiceError('MISSING_API_KEY', 'No key'));
    expect((await request(app).post('/api/aqi').send({ city: 'Delhi' })).status).toBe(503);

    mockFetchLiveAqi.mockRejectedValueOnce(new GeminiServiceError('API_ERROR', 'Upstream fail'));
    expect((await request(app).post('/api/aqi').send({ city: 'Delhi' })).status).toBe(502);

    mockGenerateCompanionPlan.mockRejectedValueOnce(
      new GeminiServiceError('MALFORMED_JSON', 'Bad JSON'),
    );
    expect(
      (await request(app).post('/api/plan').send({ profile: validProfile, aqi: validAqi })).status,
    ).toBe(502);

    resetServerRateLimiters();
    mockGenerateCompanionPlan.mockRejectedValueOnce(
      new Error('Unexpected crash with secret path /srv/secret'),
    );
    const plan500 = await request(app)
      .post('/api/plan')
      .send({ profile: validProfile, aqi: validAqi });
    expect(plan500.status).toBe(500);
    expect(plan500.body).toEqual({ error: 'Internal server error.' });
    expect(JSON.stringify(plan500.body)).not.toContain('/srv/secret');

    mockSendCompanionChat.mockRejectedValueOnce(new Error('Chat crash'));
    const chat500 = await request(app)
      .post('/api/chat')
      .send({ profile: validProfile, aqi: validAqi, history: [], message: 'Hello?' });
    expect(chat500.status).toBe(500);
    expect(chat500.body).toEqual({ error: 'Internal server error.' });

    const notFound = await request(app).get('/api/unknown-endpoint');
    expect(notFound.status).toBe(404);

    const malformedJson = await request(app)
      .post('/api/aqi')
      .set('Content-Type', 'application/json')
      .send('{"city": ');
    expect(malformedJson.status).toBe(400);
    expect(malformedJson.body).toEqual({ error: 'Malformed JSON body.' });

    const oversizedPayload = await request(app)
      .post('/api/aqi')
      .send({ city: 'Delhi', padding: 'x'.repeat(12000) });
    expect(oversizedPayload.status).toBe(413);
    expect(oversizedPayload.body).toEqual({ error: 'Request payload exceeds 10kb limit.' });
  });

  it('serves static production assets with Cache-Control differentiation and gzip compression', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'saafhawa-dist-'));
    const assetsDir = path.join(tmpDir, 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'index.html'),
      '<!doctype html><html><body>SaafHawa</body></html>',
    );
    const largeJs = `console.log("${'saafhawa-'.repeat(300)}");`;
    fs.writeFileSync(path.join(assetsDir, 'app-hash123.js'), largeJs);

    try {
      const appWithCustomDir = createApp({ serveStatic: true, distDir: tmpDir });

      const htmlRes = await request(appWithCustomDir).get('/index.html');
      expect(htmlRes.status).toBe(200);
      expect(htmlRes.headers['cache-control']).toBe(INDEX_CACHE_CONTROL);

      const assetRes = await request(appWithCustomDir)
        .get('/assets/app-hash123.js')
        .set('Accept-Encoding', 'gzip');
      expect(assetRes.status).toBe(200);
      expect(assetRes.headers['cache-control']).toBe(STATIC_CACHE_CONTROL);
      expect(assetRes.headers['content-encoding']).toBe('gzip');

      const spaFallbackRes = await request(appWithCustomDir).get('/some-client-route');
      expect(spaFallbackRes.status).toBe(200);
      expect(spaFallbackRes.headers['cache-control']).toBe(INDEX_CACHE_CONTROL);
      expect(spaFallbackRes.text).toContain('SaafHawa');

      const defaultDistApp = createApp({ serveStatic: true });
      const defaultHealth = await request(defaultDistApp).get('/api/health');
      expect(defaultHealth.status).toBe(200);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
