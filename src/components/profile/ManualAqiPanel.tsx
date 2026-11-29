import { useState, type ReactElement } from 'react';
import { MAX_AQI, MIN_AQI } from '../../constants.ts';
import type { TranslationBundle } from '../../i18n/index.ts';
import { validateManualAqi } from '../../lib/validation.ts';

/** Props for the manual CPCB AQI fallback panel. */
export interface ManualAqiPanelProps {
  isLoading: boolean;
  t: TranslationBundle;
  onApplyManualAqi: (aqi: number) => void;
}

/**
 * Collapsible fallback panel allowing users to apply a known CPCB AQI (`0–999`) directly.
 *
 * @param props - Loading flag, localization bundle, and validated manual AQI submit callback.
 * @returns Manual AQI entry panel element.
 */
export function ManualAqiPanel({
  isLoading,
  t,
  onApplyManualAqi,
}: ManualAqiPanelProps): ReactElement {
  const [manualAqiInput, setManualAqiInput] = useState<string>('245');
  const [manualAqiError, setManualAqiError] = useState<string | null>(null);
  const manualErrorId = manualAqiError ? 'manual-aqi-error' : undefined;

  const handleApply = (): void => {
    const check = validateManualAqi(manualAqiInput);
    if (!check.ok) {
      setManualAqiError(t.validationErrors[check.errorKey]);
      return;
    }
    setManualAqiError(null);
    onApplyManualAqi(check.value);
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
      <label
        htmlFor="manual-aqi-input"
        className="block text-sm font-medium text-slate-800 dark:text-slate-200"
      >
        {t.manualAqiLabel}
      </label>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t.manualAqiHint}</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          id="manual-aqi-input"
          type="number"
          min={MIN_AQI}
          max={MAX_AQI}
          value={manualAqiInput}
          aria-invalid={Boolean(manualAqiError)}
          aria-describedby={manualErrorId}
          onChange={(e) => {
            setManualAqiInput(e.target.value);
            setManualAqiError(null);
          }}
          className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 sm:max-w-[180px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          disabled={isLoading}
          onClick={handleApply}
          className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
        >
          {t.applyManualAqi}
        </button>
      </div>
      {manualAqiError && (
        <p
          id="manual-aqi-error"
          role="alert"
          className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {manualAqiError}
        </p>
      )}
    </div>
  );
}
