import type { ReactElement } from 'react';
import type { TranslationBundle } from '../i18n/index.ts';
import { MoonIcon, SunIcon } from './Icons.tsx';

/** Props for the semantic application header. */
export interface HeaderProps {
  t: TranslationBundle;
  isDark: boolean;
  onToggleTheme: () => void;
}

/**
 * Semantic top navigation bar implementing the single-row three-zone contract and skip link.
 *
 * @param props - Translation dictionary and dark-mode toggle handler.
 * @returns Header element with skip link, brand wordmark, nav links, and theme action.
 */
export function Header({ t, isDark, onToggleTheme }: HeaderProps): ReactElement {
  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-teal-500"
      >
        {t.skipToContent}
      </a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
        <a
          href="#main-content"
          className="shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 dark:text-slate-100 dark:focus-visible:outline-teal-400"
        >
          {t.appName}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex dark:text-slate-300"
        >
          <a
            href="#aqi-status"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 dark:hover:text-teal-300"
          >
            {t.navAqi}
          </a>
          <a
            href="#impact-summary"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 dark:hover:text-teal-300"
          >
            {t.navImpact}
          </a>
          <a
            href="#action-plan"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 dark:hover:text-teal-300"
          >
            {t.navPlan}
          </a>
          <a
            href="#companion-chat"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-teal-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 dark:hover:text-teal-300"
          >
            {t.navChat}
          </a>
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={t.themeToggleLabel}
          aria-pressed={isDark}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400"
        >
          {isDark ? <SunIcon /> : <MoonIcon />}
          <span>{isDark ? t.themeLight : t.themeDark}</span>
        </button>
      </div>
    </header>
  );
}
