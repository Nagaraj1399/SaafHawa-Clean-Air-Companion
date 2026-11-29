import type { ReactElement } from 'react';
import type { TranslationBundle } from '../i18n/index.ts';

/** Props for the semantic application footer. */
export interface FooterProps {
  t: TranslationBundle;
}

/**
 * Semantic footer displaying attribution and non-medical-advice guidance.
 *
 * @param props - Localized translation bundle.
 * @returns Footer landmark element.
 */
export function Footer({ t }: FooterProps): ReactElement {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
        <p>{t.footerAttribution}</p>
        <p>{t.footerDisclaimer}</p>
      </div>
    </footer>
  );
}
