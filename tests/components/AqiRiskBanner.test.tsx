import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { AqiRiskBanner } from '../../src/components/AqiRiskBanner.tsx';
import { getTranslations } from '../../src/i18n/index.ts';
import type { AqiReading } from '../../src/types/index.ts';

const liveReading: AqiReading = {
  city: 'New Delhi',
  aqi: 345,
  pm25: 195,
  pm10: 290,
  dominantPollutant: 'PM2.5',
  outlook24h: 'Severe winter inversion expected overnight.',
  observedAt: '2026-11-29T09:00:00Z',
  isManualFallback: false,
  sources: [{ title: 'CPCB Bulletin', url: 'https://cpcb.nic.in/' }],
};

describe('AqiRiskBanner', () => {
  const t = getTranslations('en');

  it('renders loading, error, and empty states cleanly', () => {
    const { rerender } = render(
      <AqiRiskBanner reading={null} isLoading={true} error={null} t={t} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent(t.aqiLoading);

    rerender(<AqiRiskBanner reading={null} isLoading={false} error="API timeout" t={t} />);
    expect(screen.getByRole('alert')).toHaveTextContent('API timeout');

    rerender(<AqiRiskBanner reading={null} isLoading={false} error={null} t={t} />);
    expect(screen.getByText(t.aqiEmptyTitle)).toBeInTheDocument();
  });

  it('renders live AQI band with icon, metrics, verified https links, and non-medical notice', async () => {
    const { container, rerender } = render(
      <AqiRiskBanner reading={liveReading} isLoading={false} error={null} t={t} />,
    );

    expect(screen.getByText('345')).toBeInTheDocument();
    expect(screen.getByText(t.bands.very_poor.label)).toBeInTheDocument();
    expect(screen.getByText(t.notMedicalAdvice)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'CPCB Bulletin' });
    expect(link).toHaveAttribute('href', 'https://cpcb.nic.in/');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <AqiRiskBanner
        reading={{ ...liveReading, isManualFallback: true, sources: [] }}
        isLoading={false}
        error={null}
        t={t}
      />,
    );
    expect(screen.getByText(t.aqiManualTag)).toBeInTheDocument();
    expect(screen.getByText(t.noSourcesNote)).toBeInTheDocument();
  });
});
