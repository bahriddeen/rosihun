import { join } from 'node:path';

import { ROOT } from '../../paths';
import { CONTENT_FONTS, fontCodepoints, isEmoji, uncoveredCharacters } from '../fontCoverage';

const inter = join(ROOT, 'node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf');
const uthman = join(ROOT, 'assets/fonts/UthmanTaha-Regular.otf');

describe('fontCodepoints', () => {
  it('reads the characters a font has', () => {
    const chars = fontCodepoints(inter);
    expect(chars.has(0xf6)).toBe(true); // ö
    expect(chars.has(0x11f)).toBe(true); // ğ
    expect(chars.has(0x628)).toBe(false); // ب
  });

  it("finds Uthman Taha's Arabic letters and its known gap (٫, the Arabic decimal mark)", () => {
    const chars = fontCodepoints(uthman);
    expect(chars.has(0x628)).toBe(true); // ب
    expect(chars.has(0xfd3e)).toBe(true); // ﴾
    expect(chars.has(0x66b)).toBe(false); // ٫
  });
});

describe('isEmoji', () => {
  it.each(['🐪', '🫏', '✅', '\uFE0F', '\u200D'])('treats %s as emoji (system font)', (c) => {
    expect(isEmoji(c)).toBe(true);
  });

  it.each(['ب', 'ö', '﴿', '1'])('does not treat %s as emoji', (c) => {
    expect(isEmoji(c)).toBe(false);
  });
});

describe('uncoveredCharacters', () => {
  it('finds no gap in Uzbek, Turkish and vowelled Arabic text', () => {
    expect(
      uncoveredCharacters('Öqiş — Kudûrî İ ı ğ ş ç ʼ ʻ «وَالْمَفْرُوضُ» ﴿قُوا﴾ ﷺ ١٢٣', CONTENT_FONTS),
    ).toEqual([]);
  });

  it('reports a character no bundled font has', () => {
    expect(uncoveredCharacters('a 𓀀 b', CONTENT_FONTS)).toEqual(['𓀀']);
  });
});
