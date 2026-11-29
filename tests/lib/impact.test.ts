import { describe, expect, it } from 'vitest';
import { calculateWeeklyImpact, summarizeActionGroup } from '../../src/lib/impact.ts';
import type { ActionItem, CompanionPlan } from '../../src/types/index.ts';

function makeItem(id: string, exposureReductionPct: number, co2SavedKgPerWeek: number): ActionItem {
  return {
    id,
    title: `Action ${id}`,
    description: 'Clean air action',
    timeframe: 'Morning',
    exposureReductionPct,
    co2SavedKgPerWeek,
    healthBenefit: 'Lower PM2.5 dose',
    why: 'Reduces inhalation',
  };
}

describe('impact calculator', () => {
  it('aggregates empty and multi-item action groups with diminishing returns', () => {
    expect(summarizeActionGroup([])).toEqual({ exposurePct: 0, co2Kg: 0, count: 0 });
    expect(summarizeActionGroup([makeItem('1', 50, 1.25), makeItem('2', 50, 2.34)])).toEqual({
      exposurePct: 75,
      co2Kg: 3.6,
      count: 2,
    });
  });

  it('caps combined exposure reduction at 95%', () => {
    expect(summarizeActionGroup([makeItem('1', 99, 10), makeItem('2', 90, 5)]).exposurePct).toBe(
      95,
    );
  });

  it('computes total and per-category weekly impact', () => {
    const plan: CompanionPlan = {
      summary: 'Weekly smog reduction plan',
      dailyRoutine: [makeItem('d1', 20, 2.5)],
      indoorHacks: [makeItem('i1', 30, 0.5)],
      sustainableSwaps: [makeItem('s1', 10, 4.2)],
    };

    const summary = calculateWeeklyImpact(plan);
    expect(summary.totalActions).toBe(3);
    expect(summary.totalCo2SavedKgPerWeek).toBe(7.2);
    expect(summary.combinedExposureReductionPct).toBe(50);
    expect(summary.byCategory.dailyRoutine).toEqual({ exposurePct: 20, co2Kg: 2.5, count: 1 });
    expect(summary.byCategory.indoorHacks).toEqual({ exposurePct: 30, co2Kg: 0.5, count: 1 });
    expect(summary.byCategory.sustainableSwaps).toEqual({ exposurePct: 10, co2Kg: 4.2, count: 1 });
  });
});
