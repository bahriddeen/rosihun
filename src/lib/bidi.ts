import { isLayoutRTL } from './direction';

/**
 * Wraps a run of text in Unicode "first strong isolate" marks (U+2068 … U+2069), so a Latin word
 * inside Arabic (or Arabic inside Uzbek) keeps its own direction and does not reorder its neighbours.
 */
export function isolate(text: string): string {
  return `⁨${text}⁩`;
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
