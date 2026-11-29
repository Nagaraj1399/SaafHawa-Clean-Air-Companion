import { TRANSLATIONS, type TranslationBundle } from './strings.ts';
import type { LanguageCode } from '../types/index.ts';

/**
 * Returns the localized UI translation bundle for the requested language code.
 *
 * @param language - Target language code (`en`, `ta`, or `hi`).
 * @returns Matching localized string bundle.
 */
export function getTranslations(language: LanguageCode): TranslationBundle {
  return TRANSLATIONS[language];
}

/**
 * Updates the `<html lang="...">` attribute to stay synchronized with the active language.
 *
 * @param language - Active language code (`en`, `ta`, or `hi`).
 * @param doc - Optional Document reference for deterministic testing.
 */
export function applyDocumentLanguage(language: LanguageCode, doc: Document = document): void {
  doc.documentElement.lang = language;
}

export type { TranslationBundle } from './strings.ts';
