import { LANGUAGES } from '@/lib/i18n/languages';

import { FONT_WEIGHTS, fontAssets, uiFontFamily } from '../fonts';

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
