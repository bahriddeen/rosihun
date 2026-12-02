import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { LANGUAGES } from '@/lib/i18n/languages';

import {
  ARABIC_FONTS,
  arabicFontFamily,
  FONT_WEIGHTS,
  fontAssets,
  LATIN_FONTS,
  latinReadingFamily,
  textSize,
  uiFontFamily,
} from '../fonts';

describe('uiFontFamily', () => {
  test('Uzbek and Turkish UI use Inter, one family per weight', () => {
    expect(uiFontFamily('uz', 'regular')).toBe('Inter_400Regular');
    expect(uiFontFamily('uz', 'semibold')).toBe('Inter_600SemiBold');
    expect(uiFontFamily('tr', 'bold')).toBe('Inter_700Bold');
  });

  test('Arabic UI uses IBM Plex Sans Arabic', () => {
    expect(uiFontFamily('ar', 'regular')).toBe('IBMPlexSansArabic_400Regular');
    expect(uiFontFamily('ar', 'medium')).toBe('IBMPlexSansArabic_500Medium');
  });

  test('every family the UI can ask for is loaded before the first screen', () => {
    for (const language of LANGUAGES) {
      for (const weight of FONT_WEIGHTS) {
        expect(Object.keys(fontAssets)).toContain(uiFontFamily(language, weight));
      }
    }
  });
});

describe('reading fonts', () => {
  test('the reading families are loaded before the first screen', () => {
    for (const family of [
      'Amiri_400Regular',
      'Amiri_700Bold',
      'NotoNaskhArabic_400Regular',
      'NotoNaskhArabic_600SemiBold',
      'NotoSerif_400Regular',
      'NotoSerif_600SemiBold',
      'UthmanTaha_400Regular',
      'UthmanTaha_700Bold',
    ]) {
      expect(Object.keys(fontAssets)).toContain(family);
    }
  });

  test("Uthman Taha is the client's font, bundled from assets/fonts", () => {
    // Jest, like Metro, turns a bundled file into an asset ID, so check the files are there.
    for (const file of ['UthmanTaha-Regular.otf', 'UthmanTaha-Bold.otf']) {
      expect(existsSync(join(__dirname, '../../../assets/fonts', file))).toBe(true);
    }
    expect(typeof fontAssets.UthmanTaha_400Regular).toBe('number');
    expect(typeof fontAssets.UthmanTaha_700Bold).toBe('number');
  });

  test('every reading family the settings can choose is loaded', () => {
    for (const font of ARABIC_FONTS) {
      for (const weight of ['regular', 'bold'] as const) {
        expect(Object.keys(fontAssets)).toContain(arabicFontFamily(font, weight));
      }
    }
    for (const font of LATIN_FONTS) {
      for (const weight of ['regular', 'bold'] as const) {
        expect(Object.keys(fontAssets)).toContain(latinReadingFamily(font, weight));
      }
    }
  });

  test('picks the family by font and weight', () => {
    expect(arabicFontFamily('uthman', 'bold')).toBe('UthmanTaha_700Bold');
    expect(arabicFontFamily('naskh', 'bold')).toBe('NotoNaskhArabic_600SemiBold');
    expect(latinReadingFamily('notoSerif', 'regular')).toBe('NotoSerif_400Regular');
  });
});

describe('textSize', () => {
  test('Latin text keeps the design size with a 1.35 line height', () => {
    expect(textSize('uz', 15)).toEqual({ fontSize: 15, lineHeight: 20 });
  });

  test('Arabic is 2 px larger from 15 px up, with a taller line', () => {
    expect(textSize('ar', 15)).toEqual({ fontSize: 17, lineHeight: 26 });
  });

  test('small Arabic text is 1 px larger', () => {
    expect(textSize('ar', 12)).toEqual({ fontSize: 13, lineHeight: 20 });
  });
});
