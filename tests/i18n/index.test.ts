import { describe, expect, it } from 'vitest';
import { applyDocumentLanguage, getTranslations } from '../../src/i18n/index.ts';

describe('i18n helpers', () => {
  it('returns localized bundles for English, Tamil, and Hindi', () => {
    expect(getTranslations('en').appName).toBe('SaafHawa');
    expect(getTranslations('ta').languageLabel).toBe('மொழி');
    expect(getTranslations('hi').languageLabel).toBe('भाषा');
  });

  it('updates documentElement.lang when switching languages', () => {
    applyDocumentLanguage('ta');
    expect(document.documentElement.lang).toBe('ta');
    applyDocumentLanguage('hi');
    expect(document.documentElement.lang).toBe('hi');
    applyDocumentLanguage('en');
    expect(document.documentElement.lang).toBe('en');
  });
});
