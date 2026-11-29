import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import App from '../src/App.tsx';
import { resetClientState } from '../src/services/apiClient.ts';
import type { AqiReading, CompanionPlan } from '../src/types/index.ts';

const mockAqi: AqiReading = {
  city: 'New Delhi',
  aqi: 365,
  pm25: 210,
  pm10: 310,
  dominantPollutant: 'PM2.5',
  outlook24h: 'Severe winter smog expected through morning.',
  observedAt: '2026-11-29T09:00:00Z',
  isManualFallback: false,
  sources: [{ title: 'CPCB Bulletin', url: 'https://cpcb.nic.in/' }],
};

const mockPlan: CompanionPlan = {
  summary: 'Family winter smog defense plan.',
  dailyRoutine: [
    {
      id: 'd1',
      title: 'Delay morning outdoor commute',
      description: 'Wait until 10 AM when inversion breaks.',
      timeframe: 'Morning',
      exposureReductionPct: 40,
      co2SavedKgPerWeek: 1.5,
      healthBenefit: 'Protects children airways',
      why: 'Inversion traps particulates near ground level early morning.',
    },
  ],
  indoorHacks: [
    {
      id: 'i1',
      title: 'Run DIY box-fan MERV-13 filter',
      description: 'Place in kids bedroom on medium speed.',
      timeframe: 'Evening & Night',
      exposureReductionPct: 50,
      co2SavedKgPerWeek: 0.4,
      healthBenefit: 'Reduces indoor PM2.5 rapidly',
      why: 'Captures fine smoke particles efficiently at low cost.',
    },
  ],
  sustainableSwaps: [
    {
      id: 's1',
      title: 'Switch to metro + carpool',
      description: 'Consolidate school drop trips with neighbors.',
      timeframe: 'Weekdays',
      exposureReductionPct: 25,
      co2SavedKgPerWeek: 12.0,
      healthBenefit: 'Cuts roadside exhaust inhalation',
      why: 'Fewer cold-start engines around school gates.',
    },
  ],
};

describe('App integration', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetClientState();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    document.documentElement.lang = 'en';
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('completes city -> AQI -> plan -> impact cards -> chat reply flow and passes vitest-axe', async () => {
    const user = userEvent.setup();

    fetchMock
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockAqi) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockPlan) })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            reply: 'Yes, seal window gaps around the box fan room.',
            isOffTopicRefusal: false,
          }),
      });

    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Check AQI & Build Plan' }));

    await waitFor(() => {
      expect(screen.getByText('365')).toBeInTheDocument();
    });

    expect(screen.getByText('Very Poor (301–400)')).toBeInTheDocument();
    expect(screen.getByText('78%')).toBeInTheDocument();
    expect(screen.getByText('13.9 kg')).toBeInTheDocument();
    expect(screen.getByText('Delay morning outdoor commute')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Indoor Hacks' }));
    expect(screen.getByText('Run DIY box-fan MERV-13 filter')).toBeInTheDocument();

    const chatInput = await screen.findByLabelText('Follow-up air-quality question');
    await user.type(chatInput, 'Should we seal the bedroom window?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => {
      expect(screen.getByRole('log')).toHaveTextContent(
        'Yes, seal window gaps around the box fan room.',
      );
    });

    expect(await axe(container)).toHaveNoViolations();
  });

  it('handles manual AQI fallback, language switch, theme toggle, rate-limit errors, and network failures', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockPlan) })
      .mockRejectedValueOnce(new Error('Network down'));

    render(<App />);

    const disabledChatInput = await screen.findByLabelText('Follow-up air-quality question');
    const chatForm = disabledChatInput.closest('form');
    if (chatForm) {
      fireEvent.change(disabledChatInput, { target: { value: 'Premature question' } });
      fireEvent.submit(chatForm);
    }

    await user.click(screen.getByRole('button', { name: 'Toggle color theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.selectOptions(screen.getByLabelText('Language'), 'ta');
    expect(document.documentElement.lang).toBe('ta');
    await user.selectOptions(screen.getByLabelText('மொழி'), 'en');

    await user.click(screen.getByRole('button', { name: 'Use manual AQI entry' }));
    await user.click(screen.getByRole('button', { name: 'Build Plan with Manual AQI' }));

    await waitFor(() => {
      expect(screen.getByText('245')).toBeInTheDocument();
    });

    const chatInput = await screen.findByLabelText('Follow-up air-quality question');
    await user.type(chatInput, 'Test error handling?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to complete the request right now.',
      );
    });

    await user.type(screen.getByLabelText('City or neighborhood'), ' Mumbai');
    await user.click(screen.getByRole('button', { name: 'Check AQI & Build Plan' }));
    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows rate-limit message on rapid plan and chat bursts', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockPlan) })
      .mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ reply: 'Ok', isOffTopicRefusal: false }),
      });

    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Use manual AQI entry' }));
    await user.click(screen.getByRole('button', { name: 'Build Plan with Manual AQI' }));

    await waitFor(() => {
      expect(screen.getByText('245')).toBeInTheDocument();
    });

    const manualInput = screen.getByLabelText('Manual CPCB AQI (0–999)');
    await user.clear(manualInput);
    await user.type(manualInput, '410');
    await user.click(screen.getByRole('button', { name: 'Build Plan with Manual AQI' }));

    await waitFor(() => {
      expect(
        screen.getByText('Please wait a few seconds before requesting another plan.'),
      ).toBeInTheDocument();
    });

    const chatInput = await screen.findByLabelText('Follow-up air-quality question');
    for (let i = 0; i < 11; i += 1) {
      await user.type(chatInput, `Q${String(i)}`);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Send' })).not.toBeDisabled();
      });
    }

    expect(screen.getByText(/Rate limit reached/i)).toBeInTheDocument();
  });
});
