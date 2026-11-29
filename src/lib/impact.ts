import { DECIMAL_TENTHS_FACTOR, MAX_COMBINED_EXPOSURE_PCT } from '../constants.ts';
import type {
  ActionItem,
  CategoryImpact,
  CompanionPlan,
  PlanCategory,
  WeeklyImpactSummary,
} from '../types/index.ts';

function roundTenths(value: number): number {
  return Math.round(value * DECIMAL_TENTHS_FACTOR) / DECIMAL_TENTHS_FACTOR;
}

/**
 * Computes combined exposure reduction using diminishing-returns compounding
 * (`1 - Π(1 - p_i / 100)`) capped at 95% so totals remain physically realistic.
 *
 * @param items - Action items to aggregate.
 * @returns Combined exposure reduction percentage and total weekly CO2 saved.
 */
export function summarizeActionGroup(items: readonly ActionItem[]): CategoryImpact {
  let remainingExposure = 1;
  let totalCo2 = 0;

  for (const item of items) {
    const fraction = Math.min(Math.max(item.exposureReductionPct, 0), 100) / 100;
    remainingExposure *= 1 - fraction;
    totalCo2 += Math.max(item.co2SavedKgPerWeek, 0);
  }

  const rawReductionPct = Math.round((1 - remainingExposure) * 100);
  return {
    exposurePct: Math.min(rawReductionPct, MAX_COMBINED_EXPOSURE_PCT),
    co2Kg: roundTenths(totalCo2),
    count: items.length,
  };
}

/**
 * Aggregates weekly household health-exposure reduction and CO2 savings across
 * Daily Routine, Indoor Hacks, and Sustainable Swaps.
 *
 * @param plan - Validated companion plan.
 * @returns Total and per-category weekly impact summary.
 */
export function calculateWeeklyImpact(plan: CompanionPlan): WeeklyImpactSummary {
  const byCategory: Record<PlanCategory, CategoryImpact> = {
    dailyRoutine: summarizeActionGroup(plan.dailyRoutine),
    indoorHacks: summarizeActionGroup(plan.indoorHacks),
    sustainableSwaps: summarizeActionGroup(plan.sustainableSwaps),
  };

  const allItems = [...plan.dailyRoutine, ...plan.indoorHacks, ...plan.sustainableSwaps];
  const combined = summarizeActionGroup(allItems);

  return {
    combinedExposureReductionPct: combined.exposurePct,
    totalCo2SavedKgPerWeek: combined.co2Kg,
    totalActions: combined.count,
    byCategory,
  };
}
