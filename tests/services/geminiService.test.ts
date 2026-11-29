import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearServiceCaches,
  createGeminiClient,
  fetchLiveAqi,
  GeminiServiceError,
  generateCompanionPlan,
  sendCompanionChat,
  type GeminiClientLike,
} from '../../src/services/geminiService.ts';
import type { AqiReading, CompanionPlan, UserProfile } from '../../src/types/index.ts';

const mockSdkGenerate = vi.fn();

vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  class MockGoogleGenAI {
    public models = {
      generateContent: mockSdkGenerate,
    };
  }
  return {
    ...actual,
    GoogleGenAI: MockGoogleGenAI,
  };
});

const sampleProfile: UserProfile = {
  city: 'New Delhi',
  hasKids: true,
  hasElderly: false,
  hasAsthma: true,
  commuteMode: 'public_transit',
  outdoorActivity: 'school_drop',
  homeType: 'apartment_closed',
  budget: 'low_budget',
  language: 'en',
};

const sampleAqi: AqiReading = {
  city: 'New Delhi',
  aqi: 345,
  pm25: 195,
  pm10: 290,
  dominantPollutant: 'PM2.5',
  outlook24h: 'High smog persists through morning.',
  observedAt: '2026-11-29T09:00:00Z',
  isManualFallback: false,
  sources: [{ title: 'CPCB', url: 'https://cpcb.nic.in/' }],
};

const samplePlan: CompanionPlan = {
  summary: 'Severe winter smog plan for a family with children.',
  dailyRoutine: [
    {
      id: 'dr-1',
      title: 'Shift outdoor errands to midday',
      description: 'Run errands between 1 PM and 3 PM when inversion lifts.',
      timeframe: '1:00 PM – 3:00 PM',
      exposureReductionPct: 35,
      co2SavedKgPerWeek: 1.2,
      healthBenefit: 'Lowers peak PM2.5 inhalation',
      why: 'Boundary layer mixing disperses ground smog midday.',
    },
  ],
  indoorHacks: [
    {
      id: 'ih-1',
      title: 'Wet mop floors instead of dry sweeping',
      description: 'Trap settled particulate dust without resuspending it.',
      timeframe: 'Daily morning',
      exposureReductionPct: 25,
      co2SavedKgPerWeek: 0.4,
      healthBenefit: 'Protects children and asthma airways indoors',
      why: 'Dry sweeping lifts settled PM10 back into breathing zones.',
    },
  ],
  sustainableSwaps: [
    {
      id: 'ss-1',
      title: 'Use metro transit for family trips',
      description: 'Replace short car/auto trips with metro + N95 walk.',
      timeframe: 'Daily commute',
      exposureReductionPct: 20,
      co2SavedKgPerWeek: 8.5,
      healthBenefit: 'Avoids roadside tailpipe exhaust',
      why: 'Reduces local NO2 and particulate emissions per passenger.',
    },
  ],
};

describe('geminiService', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    clearServiceCaches();
    mockSdkGenerate.mockReset();
    process.env.GEMINI_API_KEY = 'test-key-not-real';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('requires GEMINI_API_KEY in process.env when creating client', () => {
    delete process.env.GEMINI_API_KEY;
    expect(() => createGeminiClient()).toThrow(GeminiServiceError);

    process.env.GEMINI_API_KEY = 'unit-test-key';
    const client = createGeminiClient();
    expect(client).toBeDefined();
  });

  it('fetches live Search-grounded AQI, sanitizes sources, and caches identical queries', async () => {
    mockSdkGenerate.mockResolvedValueOnce({
      text: '```json\n{"city":"New Delhi","aqi":345,"pm25":195,"pm10":290,"dominantPollutant":"PM2.5","outlook24h":"High smog persists.","observedAt":"2026-11-29T09:00:00Z"}\n```',
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: 'https://cpcb.nic.in/', title: 'CPCB Bulletin' } },
              { web: { uri: 'javascript:alert(1)', title: 'Bad Link' } },
              { web: { uri: 'https://safar.tropmet.res.in/' } },
              {},
            ],
          },
        },
      ],
    });

    const first = await fetchLiveAqi({
      city: 'New Delhi',
      language: 'en',
      coordinates: { lat: 28.61, lng: 77.2 },
    });
    const second = await fetchLiveAqi({
      city: 'New Delhi',
      language: 'en',
      coordinates: { lat: 28.61, lng: 77.2 },
    });

    expect(mockSdkGenerate).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
    expect(first.sources).toEqual([
      { title: 'CPCB Bulletin', url: 'https://cpcb.nic.in/' },
      { title: 'https://safar.tropmet.res.in/', url: 'https://safar.tropmet.res.in/' },
    ]);
  });

  it('handles AQI errors: invalid input, empty response, malformed JSON, schema failure, and API error', async () => {
    await expect(fetchLiveAqi({ city: '', language: 'en' })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en', coordinates: { lat: 99, lng: 0 } }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });

    const emptyClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '   ' }) },
    };
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en' }, emptyClient),
    ).rejects.toMatchObject({
      code: 'EMPTY_RESPONSE',
    });

    const malformedClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '{not-json' }) },
    };
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en' }, malformedClient),
    ).rejects.toMatchObject({ code: 'MALFORMED_JSON' });

    const badSchemaClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: 'null' }) },
    };
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en' }, badSchemaClient),
    ).rejects.toMatchObject({ code: 'MALFORMED_JSON' });

    const networkClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue(new Error('Network down')) },
    };
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en' }, networkClient),
    ).rejects.toMatchObject({ code: 'API_ERROR', message: 'Network down' });

    const nonErrorThrowClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue('raw-fail') },
    };
    await expect(
      fetchLiveAqi({ city: 'Delhi', language: 'en' }, nonErrorThrowClient),
    ).rejects.toMatchObject({ code: 'API_ERROR' });
  });

  it('generates structured companion plan and caches identical profile + AQI band', async () => {
    mockSdkGenerate.mockResolvedValueOnce({
      text: JSON.stringify(samplePlan),
    });

    const first = await generateCompanionPlan(sampleProfile, sampleAqi);
    const second = await generateCompanionPlan(sampleProfile, sampleAqi);

    expect(mockSdkGenerate).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
  });

  it('handles plan generation errors cleanly', async () => {
    await expect(
      generateCompanionPlan({ ...sampleProfile, city: '' }, sampleAqi),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(
      generateCompanionPlan(sampleProfile, { ...sampleAqi, aqi: -5 }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });

    const emptyClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '' }) },
    };
    await expect(
      generateCompanionPlan(sampleProfile, sampleAqi, emptyClient),
    ).rejects.toMatchObject({ code: 'EMPTY_RESPONSE' });

    const badSchemaClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '{"summary":"only"}' }) },
    };
    await expect(
      generateCompanionPlan(sampleProfile, sampleAqi, badSchemaClient),
    ).rejects.toMatchObject({ code: 'MALFORMED_JSON' });

    const failingClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue(new Error('Upstream 503')) },
    };
    await expect(
      generateCompanionPlan(sampleProfile, sampleAqi, failingClient),
    ).rejects.toMatchObject({ code: 'API_ERROR' });

    const nonErrClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue('boom') },
    };
    await expect(
      generateCompanionPlan(sampleProfile, sampleAqi, nonErrClient),
    ).rejects.toMatchObject({ code: 'API_ERROR' });
  });

  it('handles contextual follow-up chat, refusal detection, and errors', async () => {
    mockSdkGenerate
      .mockResolvedValueOnce({
        text: 'Use an N95 mask rated for child face sizes during morning school drop-off.',
      })
      .mockResolvedValueOnce({
        text: 'I can only help with air quality, winter smog safety, and sustainable living.',
      })
      .mockResolvedValueOnce({
        text: 'That topic is outside my scope; I focus on air quality.',
      })
      .mockResolvedValueOnce({
        text: 'I cannot help with stock picks, only air quality.',
      })
      .mockResolvedValueOnce({
        text: 'I can only assist with air quality topics.',
      });

    const normal = await sendCompanionChat({
      profile: sampleProfile,
      aqi: sampleAqi,
      history: [],
      message: 'What mask should kids wear?',
    });
    expect(normal.isOffTopicRefusal).toBe(false);
    expect(normal.reply).toContain('N95');

    const refusal = await sendCompanionChat({
      profile: sampleProfile,
      aqi: sampleAqi,
      history: [],
      message: 'Write a poem about cricket.',
    });
    expect(refusal.isOffTopicRefusal).toBe(true);

    const refusal2 = await sendCompanionChat({
      profile: sampleProfile,
      aqi: sampleAqi,
      history: [],
      message: 'Code a sorting algorithm.',
    });
    expect(refusal2.isOffTopicRefusal).toBe(true);

    const refusal3 = await sendCompanionChat({
      profile: sampleProfile,
      aqi: sampleAqi,
      history: [],
      message: 'Stock picks?',
    });
    expect(refusal3.isOffTopicRefusal).toBe(true);

    const refusal4 = await sendCompanionChat({
      profile: sampleProfile,
      aqi: sampleAqi,
      history: [],
      message: 'Movie review?',
    });
    expect(refusal4.isOffTopicRefusal).toBe(true);

    await expect(
      sendCompanionChat({
        profile: sampleProfile,
        aqi: sampleAqi,
        history: [],
        message: '   ',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });

    await expect(
      sendCompanionChat({
        profile: sampleProfile,
        aqi: { ...sampleAqi, dominantPollutant: '' },
        history: [],
        message: 'Check mask?',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });

    const emptyClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockResolvedValue({ text: '' }) },
    };
    await expect(
      sendCompanionChat(
        { profile: sampleProfile, aqi: sampleAqi, history: [], message: 'Check mask?' },
        emptyClient,
      ),
    ).rejects.toMatchObject({ code: 'EMPTY_RESPONSE' });

    const errClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue(new Error('Timeout')) },
    };
    await expect(
      sendCompanionChat(
        { profile: sampleProfile, aqi: sampleAqi, history: [], message: 'Check mask?' },
        errClient,
      ),
    ).rejects.toMatchObject({ code: 'API_ERROR' });

    const nonErrClient: GeminiClientLike = {
      models: { generateContent: vi.fn().mockRejectedValue(500) },
    };
    await expect(
      sendCompanionChat(
        { profile: sampleProfile, aqi: sampleAqi, history: [], message: 'Check mask?' },
        nonErrClient,
      ),
    ).rejects.toMatchObject({ code: 'API_ERROR' });
  });
});
