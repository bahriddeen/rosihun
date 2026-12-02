import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { DRAWN_SINCE_NOUGAT, EMOJI_FALLBACKS, safeEmoji } from '../emoji';

/** Code point ranges where Unicode 10+ emoji live (Android 7 = API 24 draws emoji up to Unicode 9). */
const NEWER_RANGES: readonly [number, number][] = [
  [0x1f6d3, 0x1f6df],
  [0x1f6f4, 0x1f6ff],
  [0x1f7e0, 0x1f7ff],
  [0x1f90c, 0x1f9ff],
  [0x1fa70, 0x1faff],
];
const maybeNewer = (char: string) => {
  const cp = char.codePointAt(0) ?? 0;
  return NEWER_RANGES.some(([from, to]) => cp >= from && cp <= to);
};

const CONTENT = path.join(__dirname, '../../../../content');

function contentFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '_review' ? [] : contentFiles(full);
    return /\.(json|js)$/.test(entry.name) ? [full] : [];
  });
}

describe('safeEmoji', () => {
  test('replaces emoji newer than the phone with an older look-alike (Android only)', () => {
    expect(safeEmoji('🫏', 30)).toBe('🐴');
    expect(safeEmoji('🫏', 34)).toBe('🫏');
    expect(safeEmoji('🪙', 29)).toBe('💰');
    expect(safeEmoji('🪙', 30)).toBe('🪙');
    expect(safeEmoji('🐪', 21)).toBe('🐪');
    expect(safeEmoji('🫏', null)).toBe('🫏');
    expect(safeEmoji('2 🫏 va 3 🪙, 🐪', 24)).toBe('2 🐴 va 3 💰, 🐪');
  });

  test('every look-alike is itself drawn on Android 7', () => {
    for (const { fallback } of Object.values(EMOJI_FALLBACKS)) {
      for (const char of fallback)
        expect(maybeNewer(char) && !DRAWN_SINCE_NOUGAT.has(char)).toBe(false);
    }
  });

  test('the minimum Android versions follow the Unicode versions (13 → 30, 14 → 33, 15 → 34)', () => {
    expect(EMOJI_FALLBACKS['🪙']?.minApi).toBe(30);
    expect(EMOJI_FALLBACKS['🫘']?.minApi).toBe(33);
    expect(EMOJI_FALLBACKS['🫏']?.minApi).toBe(34);
    expect(EMOJI_FALLBACKS['🧠']?.minApi).toBe(26);
  });

  test('every emoji in content/ is drawn on Android 7 or has a look-alike', () => {
    const unclassified = new Set<string>();
    for (const file of contentFiles(CONTENT)) {
      for (const char of new Set(readFileSync(file, 'utf8'))) {
        if (!/\p{Extended_Pictographic}/u.test(char) || !maybeNewer(char)) continue;
        if (!DRAWN_SINCE_NOUGAT.has(char) && !(char in EMOJI_FALLBACKS)) unclassified.add(char);
      }
    }
    expect([...unclassified]).toEqual([]);
  });
});
