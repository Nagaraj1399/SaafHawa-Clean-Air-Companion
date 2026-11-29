import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { PlanTabs } from '../../src/components/PlanTabs.tsx';
import { getTranslations } from '../../src/i18n/index.ts';
import type { CompanionPlan } from '../../src/types/index.ts';

const plan: CompanionPlan = {
  summary: 'Balanced smog defense plan.',
  dailyRoutine: [
    {
      id: 'd1',
      title: 'Midday Errands',
      description: 'Shift outdoor errands to afternoon.',
      timeframe: '1–3 PM',
      exposureReductionPct: 30,
      co2SavedKgPerWeek: 1.5,
      healthBenefit: 'Cuts morning smog inhalation',
      why: 'Thermal mixing lowers ground PM2.5.',
    },
  ],
  indoorHacks: [
    {
      id: 'i1',
      title: 'Seal Draft Gaps',
      description: 'Use damp cloth or door sweeps during peaks.',
      timeframe: '6–10 AM',
      exposureReductionPct: 28,
      co2SavedKgPerWeek: 0.3,
      healthBenefit: 'Keeps indoor PM2.5 lower',
      why: 'Reduces infiltration during temperature inversion.',
    },
  ],
  sustainableSwaps: [
    {
      id: 's1',
      title: 'Metro + Walk',
      description: 'Replace short car trips with metro.',
      timeframe: 'Weekdays',
      exposureReductionPct: 18,
      co2SavedKgPerWeek: 9.2,
      healthBenefit: 'Avoids traffic exhaust',
      why: 'Lowers community emissions per km.',
    },
  ],
};

describe('PlanTabs', () => {
  const t = getTranslations('en');

  it('renders empty state before plan generation', () => {
    render(<PlanTabs plan={null} t={t} />);
    expect(screen.getByText(t.planEmpty)).toBeInTheDocument();
  });

  it('supports click and ArrowLeft/ArrowRight/Home/End keyboard navigation and passes vitest-axe', async () => {
    const user = userEvent.setup();
    const { container } = render(<PlanTabs plan={plan} t={t} />);

    const tab1 = screen.getByRole('tab', { name: t.categories.dailyRoutine });
    const tab2 = screen.getByRole('tab', { name: t.categories.indoorHacks });
    const tab3 = screen.getByRole('tab', { name: t.categories.sustainableSwaps });

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Midday Errands')).toBeInTheDocument();

    tab1.focus();
    await user.keyboard('{ArrowRight}');
    expect(tab2).toHaveFocus();
    expect(tab2).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Seal Draft Gaps')).toBeInTheDocument();

    await user.keyboard('{End}');
    expect(tab3).toHaveFocus();
    expect(screen.getByText('Metro + Walk')).toBeInTheDocument();

    await user.keyboard('{Home}');
    expect(tab1).toHaveFocus();
    expect(screen.getByText('Midday Errands')).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(tab3).toHaveFocus();

    await user.click(tab2);
    expect(tab2).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Escape}');
    expect(tab2).toHaveAttribute('aria-selected', 'true');

    expect(await axe(container)).toHaveNoViolations();
  });
});
