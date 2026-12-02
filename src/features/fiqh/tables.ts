import type { Lang, Localized } from '@/content/schema/common';

const ARABIC_LETTER = /[ء-يٮ-ۓۺ-ۿ]/u;
/** An Arabic run at the end of a title: Arabic letters, marks and spaces (e.g. "Tuya الإبل"). */
const TRAILING_ARABIC = /\s+([؀-ۿ][؀-ۿ\s]*)$/u;

/**
 * A table title for the UI language: the Latin titles end with the Arabic name ("Tuya الإبل"), which
 * the design shows on the side in Naskh. In the Arabic UI the Arabic title stands alone.
 */
export function splitTitle(
  title: Localized | null,
  lang: Lang,
): { main: string | null; arabic: string | null } {
  if (title === null) return { main: null, arabic: null };
  if (lang === 'ar') return { main: title.ar, arabic: null };
  const text = title[lang];
  const match = TRAILING_ARABIC.exec(text);
  if (!match || match[1] === undefined) return { main: text, arabic: null };
  return { main: text.slice(0, match.index).trim(), arabic: match[1].trim() };
}

/** Whether a cell reads right to left: its first letter (after emoji, digits, marks) is Arabic. */
export function isArabicCell(text: string): boolean {
  const firstLetter = /[\p{L}]/u.exec(text);
  return firstLetter !== null && ARABIC_LETTER.test(firstLetter[0]);
}
