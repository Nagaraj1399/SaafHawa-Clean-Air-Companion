import type { ReactElement } from 'react';
import { BUDGET_LEVELS, HOME_TYPES } from '../../constants.ts';
import type { TranslationBundle } from '../../i18n/index.ts';
import type { BudgetLevel, HomeType } from '../../types/index.ts';

/** Props for home type and budget tier selectors. */
export interface HomeFieldsProps {
  homeType: HomeType;
  budget: BudgetLevel;
  t: TranslationBundle;
  onHomeTypeChange: (homeType: HomeType) => void;
  onBudgetChange: (budget: BudgetLevel) => void;
}

/**
 * Renders accessible dropdown selectors for dwelling ventilation type and clean-air budget tier.
 *
 * @param props - Active home type, budget tier, localization strings, and change callbacks.
 * @returns Fragment containing home type and budget field containers.
 */
export function HomeFields({
  homeType,
  budget,
  t,
  onHomeTypeChange,
  onBudgetChange,
}: HomeFieldsProps): ReactElement {
  return (
    <>
      <div>
        <label
          htmlFor="home-select"
          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
        >
          {t.homeTypeLabel}
        </label>
        <select
          id="home-select"
          value={homeType}
          onChange={(e) => {
            onHomeTypeChange(e.target.value as HomeType);
          }}
          className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {HOME_TYPES.map((home) => (
            <option key={home} value={home}>
              {t.homeTypeOptions[home]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="budget-select"
          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
        >
          {t.budgetLabel}
        </label>
        <select
          id="budget-select"
          value={budget}
          onChange={(e) => {
            onBudgetChange(e.target.value as BudgetLevel);
          }}
          className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {BUDGET_LEVELS.map((level) => (
            <option key={level} value={level}>
              {t.budgetOptions[level]}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
