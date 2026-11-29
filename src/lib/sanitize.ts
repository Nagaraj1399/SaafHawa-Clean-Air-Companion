import { MAX_SOURCES, MODEL_TEXT_MAX_LENGTH } from '../constants.ts';
import type { GroundingSource } from '../types/index.ts';

/**
 * Strips ASCII control characters (`0x00–0x1F`, `0x7F`) from untrusted text.
 *
 * @param input - Raw string value.
 * @returns String without control characters.
 */
export function stripControlChars(input: string): string {
  let result = '';
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    const isControl = (code >= 0 && code <= 31) || code === 127;
    result += isControl ? ' ' : input.charAt(index);
  }
  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Sanitizes untrusted text by removing control characters, collapsing whitespace, and capping length.
 *
 * @param input - Raw text value.
 * @param maxLength - Maximum permitted string length.
 * @returns Cleaned and bounded plain-text string.
 */
export function sanitizeText(input: string, maxLength: number = MODEL_TEXT_MAX_LENGTH): string {
  const cleaned = stripControlChars(input);
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength).trim();
}

/**
 * Escapes delimiter characters and wraps untrusted user text inside `<user_data>` tags
 * so prompt instructions never interpret user strings as system directives.
 *
 * @param field - Safe field label identifying the data slot.
 * @param value - Untrusted user-supplied string.
 * @param maxLength - Maximum permitted string length.
 * @returns Delimited data block safe for inclusion in Gemini prompts.
 */
export function wrapUserDelimiter(
  field: string,
  value: string,
  maxLength: number = MODEL_TEXT_MAX_LENGTH,
): string {
  const safeField = field.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeValue = sanitizeText(value, maxLength).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<user_data field="${safeField}">${safeValue}</user_data>`;
}

/**
 * Validates and normalizes an external URL, permitting strictly `https:` URLs and
 * blocking `javascript:`, `data:`, `http:`, or malformed links.
 *
 * @param rawUrl - Candidate URL string.
 * @returns Normalized `https://` URL or `null` if rejected.
 */
export function sanitizeHttpsUrl(rawUrl: string): string | null {
  const trimmed = stripControlChars(rawUrl);
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Filters and sanitizes external citation sources returned by search grounding.
 *
 * @param rawSources - Untrusted array of candidate source objects.
 * @returns Deduplicated, HTTPS-only grounding sources bounded by `MAX_SOURCES`.
 */
export function sanitizeSources(rawSources: unknown): GroundingSource[] {
  if (!Array.isArray(rawSources)) {
    return [];
  }
  const seen = new Set<string>();
  const verified: GroundingSource[] = [];
  for (const item of rawSources) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const candidate = item as Record<string, unknown>;
    const rawUrl = typeof candidate.url === 'string' ? candidate.url : '';
    const safeUrl = sanitizeHttpsUrl(rawUrl);
    if (!safeUrl || seen.has(safeUrl)) {
      continue;
    }
    seen.add(safeUrl);
    const rawTitle = typeof candidate.title === 'string' ? candidate.title : safeUrl;
    const title = sanitizeText(rawTitle, 120) || safeUrl;
    verified.push({ title, url: safeUrl });
    if (verified.length >= MAX_SOURCES) {
      break;
    }
  }
  return verified;
}
