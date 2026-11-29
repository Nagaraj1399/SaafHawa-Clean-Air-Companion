import { memo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import type { TranslationBundle } from '../i18n/index.ts';
import type { CompanionPlan, PlanCategory } from '../types/index.ts';

/** Props for the 3-tab personalised action plan view. */
export interface PlanTabsProps {
  plan: CompanionPlan | null;
  t: TranslationBundle;
}

const TAB_KEYS: readonly PlanCategory[] = ['dailyRoutine', 'indoorHacks', 'sustainableSwaps'];

/**
 * Renders Daily Routine, Indoor Hacks, and Sustainable Swaps inside an accessible
 * ARIA tablist supporting Left/Right/Home/End keyboard navigation.
 *
 * @param props - Structured companion plan and localization dictionary.
 * @returns Action plan section element.
 */
export const PlanTabs = memo(function PlanTabs({ plan, t }: PlanTabsProps): ReactElement {
  const [activeTab, setActiveTab] = useState<PlanCategory>('dailyRoutine');
  const tabRefs = useRef<Record<PlanCategory, HTMLButtonElement | null>>({
    dailyRoutine: null,
    indoorHacks: null,
    sustainableSwaps: null,
  });

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TAB_KEYS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TAB_KEYS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  };

  const items = plan ? plan[activeTab] : [];

  return (
    <section
      id="action-plan"
      aria-labelledby="action-plan-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2
        id="action-plan-heading"
        className="text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        {t.planHeading}
      </h2>

      {!plan ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{t.planEmpty}</p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {plan.summary}
          </p>

          <div
            role="tablist"
            aria-label={t.planHeading}
            className="mt-5 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950"
          >
            {TAB_KEYS.map((tabKey, index) => {
              const selected = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  ref={(el) => {
                    tabRefs.current[tabKey] = el;
                  }}
                  id={`tab-${tabKey}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`tabpanel-${tabKey}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    setActiveTab(tabKey);
                  }}
                  onKeyDown={(e) => {
                    handleTabKeyDown(e, index);
                  }}
                  className={`min-h-[40px] flex-1 whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 ${
                    selected
                      ? 'bg-white text-teal-900 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                      : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                  }`}
                >
                  {t.categories[tabKey]}
                </button>
              );
            })}
          </div>

          <div
            id={`tabpanel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3"
          >
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {`${t.timeframeLabel}: ${item.timeframe}`}
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200">
                    <span className="font-medium">{t.exposureBadgeLabel}</span>
                    <span className="font-mono-tabular font-bold text-teal-800 dark:text-teal-300">
                      -{item.exposureReductionPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200">
                    <span className="font-medium">{t.co2BadgeLabel}</span>
                    <span className="font-mono-tabular font-bold text-emerald-800 dark:text-emerald-300">
                      {item.co2SavedKgPerWeek} kg
                    </span>
                  </div>
                  <p className="pt-1 text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.healthBenefitLabel}:{' '}
                    </span>
                    {item.healthBenefit}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.whyLabel}:{' '}
                    </span>
                    {item.why}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
});
