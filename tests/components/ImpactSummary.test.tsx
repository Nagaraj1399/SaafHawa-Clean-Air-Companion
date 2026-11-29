import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ImpactSummary } from '../../src/components/ImpactSummary.tsx';
import { getTranslations } from '../../src/i18n/index.ts';
import type { WeeklyImpactSummary } from '../../src/types/index.ts';

const impact: WeeklyImpactSummary = {
  combinedExposureReductionPct: 62,
  totalCo2SavedKgPerWeek: 11.4,
  totalActions: 9,
  byCategory: {
    dailyRoutine: { exposurePct: 35, co2Kg: 2.1, count: 3 },
    indoorHacks: { exposurePct: 40, co2Kg: 0.8, count: 3 },
    sustainableSwaps: { exposurePct: 20, co2Kg: 8.5, count: 3 },
  },
};

describe('ImpactSummary', () => {
  const t = getTranslations('en');

  it('returns null before a plan exists', () => {
    const { container } = render(<ImpactSummary impact={null} t={t} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders totals, accessible SVG chart with text alternative, and passes vitest-axe', async () => {
    const { container } = render(<ImpactSummary impact={impact} t={t} />);

    expect(screen.getByText('62%')).toBeInTheDocument();
    expect(screen.getByText('11.4 kg')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();

    const chart = screen.getByRole('img', { name: /Impact breakdown by action category/i });
    expect(chart).toBeInTheDocument();
    expect(screen.getByText(/Daily Routine: 35% exposure drop/i)).toBeInTheDocument();

    expect(await axe(container)).toHaveNoViolations();
  });
});
