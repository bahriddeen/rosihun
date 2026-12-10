import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ROOT } from '../paths';

/**
 * Which characters the app's fonts can draw, read from each font file's character map (the OpenType
 * `cmap` table, formats 4 and 12) without a font library. `content:check` uses it to prove every
 * character in the content has a font; emoji use the phone's own emoji font and are only listed.
 */

/** Regular weights of the UI fonts and the reading fonts (coverage is the same across weights). */
export const CONTENT_FONTS: readonly string[] = [
  'node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',
  'node_modules/@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf',
  'node_modules/@expo-google-fonts/noto-naskh-arabic/400Regular/NotoNaskhArabic_400Regular.ttf',
  'node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.ttf',
  'node_modules/@expo-google-fonts/noto-serif/400Regular/NotoSerif_400Regular.ttf',
  'assets/fonts/UthmanTaha-Regular.otf',
].map((path) => join(ROOT, path));

function readFormat4(font: Buffer, at: number, out: Set<number>): void {
  const segCountX2 = font.readUInt16BE(at + 6);
  const ends = at + 14;
  const starts = ends + segCountX2 + 2;
  const deltas = starts + segCountX2;
  const rangeOffsets = deltas + segCountX2;
  for (let s = 0; s < segCountX2 / 2; s++) {
    const end = font.readUInt16BE(ends + 2 * s);
    const start = font.readUInt16BE(starts + 2 * s);
    const delta = font.readInt16BE(deltas + 2 * s);
    const rangeOffset = font.readUInt16BE(rangeOffsets + 2 * s);
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let glyph = 0;
      if (rangeOffset === 0) glyph = (c + delta) & 0xffff;
      else {
        const index = font.readUInt16BE(rangeOffsets + 2 * s + rangeOffset + 2 * (c - start));
        glyph = index === 0 ? 0 : (index + delta) & 0xffff;
      }
      if (glyph !== 0) out.add(c);
    }
  }
}

function readFormat12(font: Buffer, at: number, out: Set<number>): void {
  const groups = font.readUInt32BE(at + 12);
  for (let g = 0; g < groups; g++) {
    const record = at + 16 + g * 12;
    const start = font.readUInt32BE(record);
    const end = font.readUInt32BE(record + 4);
    const firstGlyph = font.readUInt32BE(record + 8);
    for (let c = start; c <= end; c++) if (firstGlyph + (c - start) !== 0) out.add(c);
  }
}

const cache = new Map<string, Set<number>>();

/** Every Unicode code point the font maps to a real glyph. */
export function fontCodepoints(file: string): Set<number> {
  const cached = cache.get(file);
  if (cached !== undefined) return cached;
  const font = readFileSync(file);
  let cmap = -1;
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const record = 12 + i * 16;
    if (font.toString('latin1', record, record + 4) === 'cmap')
      cmap = font.readUInt32BE(record + 8);
  }
  if (cmap < 0) throw new Error(`${file}: no character map (cmap table)`);
  const out = new Set<number>();
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const record = cmap + 4 + i * 8;
    const platform = font.readUInt16BE(record);
    const encoding = font.readUInt16BE(record + 2);
    if (platform !== 0 && !(platform === 3 && (encoding === 1 || encoding === 10))) continue;
    const subtable = cmap + font.readUInt32BE(record + 4);
    const format = font.readUInt16BE(subtable);
    if (format === 4) readFormat4(font, subtable, out);
    else if (format === 12) readFormat12(font, subtable, out);
  }
  cache.set(file, out);
  return out;
}

const EMOJI = /\p{Extended_Pictographic}|[\u200D\uFE0E\uFE0F⃣]|[\u{1F3FB}-\u{1F3FF}]/u;

/** Emoji and their joiners and modifiers, drawn by the phone's emoji font. */
export function isEmoji(char: string): boolean {
  return EMOJI.test(char);
}

/** The distinct characters of `text` (except spaces and emoji) that none of the fonts has, in order. */
export function uncoveredCharacters(text: string, fonts: readonly string[]): string[] {
  const maps = fonts.map(fontCodepoints);
  const seen = new Set<string>();
  const missing: string[] = [];
  for (const char of text) {
    if (seen.has(char)) continue;
    seen.add(char);
    if (/\s/u.test(char) || isEmoji(char)) continue;
    const code = char.codePointAt(0) ?? 0;
    if (!maps.some((map) => map.has(code))) missing.push(char);
  }
  return missing;
}
