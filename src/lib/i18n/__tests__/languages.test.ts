import { detectInitialLanguage, isLanguage, isRTL, LANGUAGES } from '../languages';

describe('languages', () => {
  test('the app supports exactly Uzbek, Turkish and Arabic', () => {
    expect(LANGUAGES).toEqual(['uz', 'tr', 'ar']);
  });

  test('only Arabic is right-to-left', () => {
    expect(isRTL('ar')).toBe(true);
    expect(isRTL('uz')).toBe(false);
    expect(isRTL('tr')).toBe(false);
  });

  test('recognises supported language codes only', () => {
    expect(isLanguage('ar')).toBe(true);
    expect(isLanguage('ru')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
  });
});

describe('detectInitialLanguage', () => {
  test('picks the first supported device language', () => {
    expect(detectInitialLanguage(['en', 'ar'])).toBe('ar');
    expect(detectInitialLanguage(['tr', 'uz'])).toBe('tr');
  });

  test('accepts region-tagged codes', () => {
    expect(detectInitialLanguage(['uz-Latn-UZ'])).toBe('uz');
  });

  test('falls back to uz for unsupported or missing device languages', () => {
    expect(detectInitialLanguage(['ru', 'en'])).toBe('uz');
    expect(detectInitialLanguage([null, undefined])).toBe('uz');
    expect(detectInitialLanguage([])).toBe('uz');
  });
});
