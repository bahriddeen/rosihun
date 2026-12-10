import { isLayoutRTL } from './direction';

/**
 * Wraps a run of text in Unicode "first strong isolate" marks (U+2068 … U+2069), so a Latin word
 * inside Arabic (or Arabic inside Uzbek) keeps its own direction and does not reorder its neighbours.
 */
export function isolate(text: string): string {
  return `\u2068${text}\u2069`;
}

/** Letters of the right-to-left scripts (Hebrew, Arabic and their presentation forms). */
const RTL_LETTER = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;

/**
 * Android and iOS take a paragraph's direction from its first letter, so an Uzbek question that starts
 * with an Arabic word ("الفقير (faqir) kim?") would read right to left, with "?" on the left. Returns the
 * invisible mark (LRM / RLM) to put in front when the first letter sets the other direction, else ''.
 */
export function paragraphDirectionMark(text: string, rtl: boolean = isLayoutRTL()): string {
  const first = /\p{L}/u.exec(text)?.[0];
  if (first === undefined || RTL_LETTER.test(first) === rtl) return '';
  return rtl ? '\u200F' : '\u200E';
}

/** Arabic vowel marks (harakat): tanwin, fatha … sukun and the other combining marks, and the dagger alif. */
const HARAKAT = /[ً-ٰٟ]/g;

/** The text without vowel marks, for the reader's "hide harakat" option. Letters are untouched. */
export function stripHarakat(text: string): string {
  return text.replace(HARAKAT, '');
}

/**
 * Arabic text always sits on the right edge. React Native swaps left and right when the whole UI is
 * right-to-left, so in Arabic UI the right edge is written 'left'.
 */
export function arabicTextAlign(): 'left' | 'right' {
  return isLayoutRTL() ? 'left' : 'right';
}

/** Whether the first letter of `text` is right-to-left (Arabic). Digits, spaces and marks are skipped. */
export function startsRightToLeft(text: string): boolean {
  const first = /\p{L}/u.exec(text)?.[0];
  return first !== undefined && RTL_LETTER.test(first);
}

/**
 * Where text the user typed (a note) sits: on the side its first letter reads from, like a phone's own
 * notes app; before any letter, at the start of the UI. Written the React Native way (`left` is the
 * start edge in a right-to-left UI).
 */
export function textAlignFor(text: string): 'left' | 'right' {
  if (!/\p{L}/u.test(text)) return 'left';
  if (startsRightToLeft(text)) return arabicTextAlign();
  return isLayoutRTL() ? 'right' : 'left';
}
