import { toNewUzbek } from './uzbek';

/*
 * Finding text in the book whatever the spelling: harakat, letter forms, old Uzbek letters, accents.
 * Unlike `normalizeArabic` (search index, question links) it works letter by letter and remembers
 * where each letter came from, so a match can be shown or highlighted in the original text.
 * Used to find highlights again after a content update, and by search in the reader.
 */

export type Script = 'arabic' | 'latin';

/** The normalized text and, for each of its letters, its position in the original. */
export type Normalized = { text: string; map: number[] };

// Harakat and other marks, superscript alef, Quranic annotation marks, tatweel, invisible direction marks.
const ARABIC_MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C-\u200F]/;
const ARABIC_LETTERS: Record<string, string> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ى: 'ي',
  ة: 'ه',
  ؤ: 'و',
  ئ: 'ي',
};
const ARABIC_PUNCTUATION = /[،؛؟۔.,:;!?()[\]{}﴿﴾«»"“”\-–—…]/;
const ARABIC_INDIC_ZERO = 0x0660;
const APOSTROPHES = /[ʻʼ'‘’`]/;

function arabicLetter(letter: string): string | null {
  if (ARABIC_MARK.test(letter)) return null;
  if (ARABIC_PUNCTUATION.test(letter) || /\s/.test(letter)) return ' ';
  if (/[٠-٩]/.test(letter)) return String(letter.charCodeAt(0) - ARABIC_INDIC_ZERO);
  return ARABIC_LETTERS[letter] ?? letter;
}

function latinLetter(letter: string): string | null {
  if (APOSTROPHES.test(letter)) return null;
  if (/\s/.test(letter)) return ' ';
  if (letter === 'İ' || letter === 'I' || letter === 'ı') return 'i';
  // ö → o, ş → s, ç → c, ğ → g, â → a …: the letter without its accent.
  return letter.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Old Uzbek spellings (oʻ, sh, ch …) turned into the new letters word by word, with each new letter
 * pointing at the first of the letters it came from.
 */
function newUzbekLetters(text: string): { letters: string[]; from: number[] } {
  const letters: string[] = [];
  const from: number[] = [];
  for (const word of text.matchAll(/\S+|\s+/g)) {
    const original = word[0];
    const start = word.index;
    const converted = /\S/.test(original) ? toNewUzbek(original).text : original;
    let j = 0;
    for (let i = 0; i < converted.length; i++) {
      letters.push(converted.charAt(i));
      from.push(start + Math.min(j, original.length - 1));
      // A changed letter that stands for two old ones (sh → ş, oʻ → ö) moves past both.
      const extra = original.length - j - (converted.length - i);
      j += converted.charAt(i) !== original.charAt(j) && extra > 0 ? 2 : 1;
    }
  }
  return { letters, from };
}

/** The text for matching, with where each letter came from. Spaces are collapsed and trimmed. */
export function normalizeForSearch(text: string, script: Script): Normalized {
  const source =
    script === 'latin'
      ? newUzbekLetters(text)
      : { letters: Array.from(text), from: Array.from(text, (_, i) => i) };
  // Array.from splits by code point; the Arabic text has none outside the basic plane, so i = index.
  let out = '';
  const map: number[] = [];
  source.letters.forEach((letter, i) => {
    const normalized = script === 'latin' ? latinLetter(letter) : arabicLetter(letter);
    if (normalized === null) return;
    if (normalized === ' ' && (out.length === 0 || out.endsWith(' '))) return;
    out += normalized;
    for (let k = 0; k < normalized.length; k++) map.push(source.from[i] ?? 0);
  });
  if (out.endsWith(' ')) {
    out = out.slice(0, -1);
    map.pop();
  }
  return { text: out, map };
}

/** Every place `query` appears in `original` (in its own spelling), as original positions. */
export function findMatches(
  original: string,
  query: string,
  script: Script,
): { start: number; end: number }[] {
  return matchesIn(original, normalizeForSearch(original, script), query, script);
}

/**
 * `findMatches` with `original` already normalized (`normalizeForSearch(original, script)`): for
 * many searches in the same long text, which is then cleaned up only once.
 */
export function matchesIn(
  original: string,
  normalized: Normalized,
  query: string,
  script: Script,
): { start: number; end: number }[] {
  const needle = normalizeForSearch(query, script).text;
  if (!needle) return [];
  const { text, map } = normalized;
  const matches: { start: number; end: number }[] = [];
  for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length)) {
    const start = map[at] ?? 0;
    let end = (map[at + needle.length - 1] ?? start) + 1;
    // The marks over the last letter belong to it (and the rest of an old two-letter spelling).
    while (end < original.length && map[at + needle.length] !== end && isTail(original, end, script))
      end++;
    matches.push({ start, end });
  }
  return matches;
}

/** A letter that normalizes to nothing and so belongs to the letter before it. */
function isTail(original: string, at: number, script: Script): boolean {
  const letter = original.charAt(at);
  return script === 'arabic' ? ARABIC_MARK.test(letter) : APOSTROPHES.test(letter);
}
