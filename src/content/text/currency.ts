import type { Lang } from '../schema/common';

/**
 * The money in the fiqh problems: the client wrote Turkish lira in every language; the owner decided
 * (26 Nov 2026, replacing Q11) to name it söm in Uzbek, TL in Turkish and dirham in Arabic.
 * Only the name changes; the amounts stay as written.
 */
export function localizeMoney(text: string, lang: Lang): string {
  if (lang === 'uz') return text.replace(/\bTL\b/g, 'söm');
  if (lang === 'ar') return text.replace(/ليرة/g, 'درهم');
  return text;
}
