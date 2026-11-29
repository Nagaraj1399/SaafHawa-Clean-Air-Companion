import type { ReactElement } from 'react';
import { COMMUTE_MODES, OUTDOOR_ACTIVITIES } from '../../constants.ts';
import type { TranslationBundle } from '../../i18n/index.ts';
import type { CommuteMode, OutdoorActivity } from '../../types/index.ts';

/** Props for daily commute and outdoor activity selectors. */
export interface CommuteFieldsProps {
  commuteMode: CommuteMode;
  outdoorActivity: OutdoorActivity;
  t: TranslationBundle;
  onCommuteChange: (mode: CommuteMode) => void;
  onOutdoorChange: (activity: OutdoorActivity) => void;
}

/**
 * Renders accessible dropdown selectors for primary commute mode and daily outdoor activity.
 *
 * @param props - Active commute/outdoor values, localization strings, and change callbacks.
 * @returns Fragment containing the two select field containers.
 */
export function CommuteFields({
  commuteMode,
  outdoorActivity,
  t,
  onCommuteChange,
  onOutdoorChange,
}: CommuteFieldsProps): ReactElement {
  return (
    <>
      <div>
        <label
          htmlFor="commute-select"
          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
        >
          {t.commuteLabel}
        </label>
        <select
          id="commute-select"
          value={commuteMode}
          onChange={(e) => {
            onCommuteChange(e.target.value as CommuteMode);
          }}
          className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {COMMUTE_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {t.commuteOptions[mode]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="outdoor-select"
          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
        >
          {t.outdoorLabel}
        </label>
        <select
          id="outdoor-select"
          value={outdoorActivity}
          onChange={(e) => {
            onOutdoorChange(e.target.value as OutdoorActivity);
          }}
          className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          {OUTDOOR_ACTIVITIES.map((activity) => (
            <option key={activity} value={activity}>
              {t.outdoorOptions[activity]}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
