import { cleanText } from './clean';

/**
 * Normalizes Arabic text for matching and search, never for display.
 * Two spellings of the same words (different harakat, alef forms, punctuation) give the same result.
 * The build uses it for the search index and for linking questions to the book; the app uses it on
 * the user's search query, so both sides always agree.
 */

// Harakat and other combining marks (U+064B–U+065F), superscript alef (U+0670),
// Quranic annotation marks (U+06D6–U+06ED) and tatweel (U+0640).
const MARKS = /[ً-ٰٟۖ-ۭـ]/g;

const LETTERS: Record<string, string> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ى: 'ي',
  ة: 'ه',
  ؤ: 'و',
  ئ: 'ي',
};

// Arabic and Latin punctuation, brackets (including the Quran brackets ﴿ ﴾), dashes, quotes, ellipsis.
const PUNCTUATION = /[،؛؟۔.,:;!?()[\]{}﴿﴾«»"“”\-–—…]/g;

const ARABIC_INDIC_ZERO = 0x0660;

export function normalizeArabic(text: string): string {
  return cleanText(text)
    .replace(MARKS, '')
    .replace(/[أإآٱىةؤئ]/g, (letter) => LETTERS[letter] ?? letter)
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - ARABIC_INDIC_ZERO))
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
