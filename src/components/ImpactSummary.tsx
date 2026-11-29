import { memo, type ReactElement } from 'react';
import {
  IMPACT_CHART_BAR_HEIGHT,
  IMPACT_CHART_LABEL_WIDTH,
  IMPACT_CHART_RIGHT_PAD,
  IMPACT_CHART_ROW_GAP,
  IMPACT_CHART_WIDTH,
} from '../constants.ts';
import type { TranslationBundle } from '../i18n/index.ts';
import type { PlanCategory, WeeklyImpactSummary } from '../types/index.ts';

/** Props for the weekly impact summary and accessible SVG chart. */
export interface ImpactSummaryProps {
  impact: WeeklyImpactSummary | null;
  t: TranslationBundle;
}

const CATEGORIES: readonly PlanCategory[] = ['dailyRoutine', 'indoorHacks', 'sustainableSwaps'];

function ImpactMetricsGrid({
  impact,
  t,
}: {
  impact: WeeklyImpactSummary;
  t: TranslationBundle;
}): ReactElement {
  return (
    <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.combinedExposureLabel}
        </dt>
        <dd className="font-mono-tabular mt-1 text-3xl font-bold text-teal-800 dark:text-teal-300">
          {impact.combinedExposureReductionPct}%
        </dd>
      </div>
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.weeklyCo2Label}
        </dt>
        <dd className="font-mono-tabular mt-1 text-3xl font-bold text-emerald-800 dark:text-emerald-300">
          {impact.totalCo2SavedKgPerWeek} kg
        </dd>
      </div>
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
        <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.totalActionsLabel}
        </dt>
        <dd className="font-mono-tabular mt-1 text-3xl font-bold text-slate-900 dark:text-slate-100">
          {impact.totalActions}
        </dd>
      </div>
    </dl>
  );
}

function ImpactChartRow({
  label,
  exposurePct,
  y,
  maxTrackWidth,
}: {
  label: string;
  exposurePct: number;
  y: number;
  maxTrackWidth: number;
}): ReactElement {
  const barWidth = Math.max((exposurePct / 100) * maxTrackWidth, 6);
  return (
    <g transform={`translate(0, ${String(y)})`}>
      <text
        x="0"
        y={IMPACT_CHART_BAR_HEIGHT / 2 + 4}
        fill="currentColor"
        fontSize="13"
        fontWeight="500"
      >
        {label}
      </text>
      <rect
        x={IMPACT_CHART_LABEL_WIDTH}
        y="0"
        width={maxTrackWidth}
        height={IMPACT_CHART_BAR_HEIGHT}
        rx="6"
        className="fill-slate-100 dark:fill-slate-800"
      />
      <rect
        x={IMPACT_CHART_LABEL_WIDTH}
        y="0"
        width={barWidth}
        height={IMPACT_CHART_BAR_HEIGHT}
        rx="6"
        className="fill-teal-700 dark:fill-teal-400"
      />
      <text
        x={IMPACT_CHART_LABEL_WIDTH + maxTrackWidth + 10}
        y={IMPACT_CHART_BAR_HEIGHT / 2 + 4}
        fill="currentColor"
        fontSize="12"
        fontWeight="600"
      >
        {`${String(exposurePct)}%`}
      </text>
    </g>
  );
}

function ImpactBreakdownChart({
  impact,
  t,
  accessibleDescription,
}: {
  impact: WeeklyImpactSummary;
  t: TranslationBundle;
  accessibleDescription: string;
}): ReactElement {
  const maxTrackWidth = IMPACT_CHART_WIDTH - IMPACT_CHART_LABEL_WIDTH - IMPACT_CHART_RIGHT_PAD;
  const chartHeight = CATEGORIES.length * (IMPACT_CHART_BAR_HEIGHT + IMPACT_CHART_ROW_GAP) + 12;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.chartTitle}</h3>
      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${String(IMPACT_CHART_WIDTH)} ${String(chartHeight)}`}
          role="img"
          aria-label={`${t.chartTitle}. ${accessibleDescription}`}
          className="h-auto w-full max-w-2xl text-slate-800 dark:text-slate-200"
        >
          {CATEGORIES.map((category, idx) => (
            <ImpactChartRow
              key={category}
              label={t.categories[category]}
              exposurePct={impact.byCategory[category].exposurePct}
              y={idx * (IMPACT_CHART_BAR_HEIGHT + IMPACT_CHART_ROW_GAP) + 8}
              maxTrackWidth={maxTrackWidth}
            />
          ))}
        </svg>
      </div>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-semibold">{t.chartSummaryPrefix} </span>
        <span>{accessibleDescription}</span>
      </p>
    </div>
  );
}

/**
 * Displays aggregate weekly exposure drop, CO2 avoided, and an inline SVG bar chart
 * paired with a full text alternative for screen readers.
 *
 * @param props - Calculated weekly impact summary and translation bundle.
 * @returns Impact summary section or `null` before a plan is generated.
 */
export const ImpactSummary = memo(function ImpactSummary({
  impact,
  t,
}: ImpactSummaryProps): ReactElement | null {
  if (!impact) {
    return null;
  }

  const accessibleDescription = CATEGORIES.map((category) => {
    const item = impact.byCategory[category];
    return `${t.categories[category]}: ${String(item.exposurePct)}% exposure drop, ${String(item.co2Kg)} kg CO2 avoided`;
  }).join('; ');

  return (
    <section
      id="impact-summary"
      aria-labelledby="impact-summary-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="impact-summary-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          {t.impactHeading}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.impactSubheading}</p>
      </div>
      <ImpactMetricsGrid impact={impact} t={t} />
      <ImpactBreakdownChart impact={impact} t={t} accessibleDescription={accessibleDescription} />
    </section>
  );
});
