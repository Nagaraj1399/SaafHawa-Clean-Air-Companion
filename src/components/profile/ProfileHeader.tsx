import type { ReactElement } from 'react';
import { SUPPORTED_LANGUAGES } from '../../constants.ts';
import type { TranslationBundle } from '../../i18n/index.ts';
import type { LanguageCode } from '../../types/index.ts';

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
};

/** Props for the profile form title and language selector header. */
export interface ProfileHeaderProps {
  language: LanguageCode;
  t: TranslationBundle;
  onLanguageChange: (language: LanguageCode) => void;
}

/**
 * Renders the profile card heading, subheading, and localized language selector (`en`/`ta`/`hi`).
 *
 * @param props - Active language, translation dictionary, and language change callback.
 * @returns Profile header bar element.
 */
export function ProfileHeader({ language, t, onLanguageChange }: ProfileHeaderProps): ReactElement {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
      <div>
        <h2
          id="profile-section-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          {t.profileHeading}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.profileSubheading}</p>
      </div>

      <div className="flex flex-col gap-1.5 sm:items-end">
        <label
          htmlFor="language-select"
          className="text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          {t.languageLabel}
        </label>
        <select
          id="language-select"
          value={language}
          onChange={(e) => {
            onLanguageChange(e.target.value as LanguageCode);
          }}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:outline-teal-400"
        >
          {SUPPORTED_LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
