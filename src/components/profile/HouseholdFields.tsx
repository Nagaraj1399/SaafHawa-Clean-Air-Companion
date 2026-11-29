import type { ReactElement } from 'react';
import type { TranslationBundle } from '../../i18n/index.ts';

/** Props for household sensitivity toggles (children, elderly, asthma). */
export interface HouseholdFieldsProps {
  hasKids: boolean;
  hasElderly: boolean;
  hasAsthma: boolean;
  t: TranslationBundle;
  onChange: (patch: { hasKids?: boolean; hasElderly?: boolean; hasAsthma?: boolean }) => void;
}

/**
 * Accessible fieldset grouping household air-pollution vulnerability checkboxes.
 *
 * @param props - Current household flags, localization strings, and patch callback.
 * @returns Fieldset element with three accessible checkboxes.
 */
export function HouseholdFields({
  hasKids,
  hasElderly,
  hasAsthma,
  t,
  onChange,
}: HouseholdFieldsProps): ReactElement {
  return (
    <fieldset className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
      <legend className="px-1 text-sm font-medium text-slate-800 dark:text-slate-200">
        {t.householdLegend}
      </legend>
      <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={hasKids}
            onChange={(e) => {
              onChange({ hasKids: e.target.checked });
            }}
            className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          />
          <span>{t.hasKidsLabel}</span>
        </label>
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={hasElderly}
            onChange={(e) => {
              onChange({ hasElderly: e.target.checked });
            }}
            className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          />
          <span>{t.hasElderlyLabel}</span>
        </label>
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={hasAsthma}
            onChange={(e) => {
              onChange({ hasAsthma: e.target.checked });
            }}
            className="h-4 w-4 rounded border-slate-400 text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          />
          <span>{t.hasAsthmaLabel}</span>
        </label>
      </div>
    </fieldset>
  );
}
