/** The app's UI languages. Arabic is right-to-left. */
export const LANGUAGES = ['uz', 'tr', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'uz';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

export function isRTL(language: Language): boolean {
  return language === 'ar';
}

/**
 * First supported language among the device's preferred languages (most preferred first),
 * e.g. from expo-localization's getLocales(). Falls back to Uzbek.
 */
export function detectInitialLanguage(
  deviceLanguageCodes: readonly (string | null | undefined)[],
): Language {
  for (const code of deviceLanguageCodes) {
    const base = code?.toLowerCase().split('-')[0];
    if (isLanguage(base)) {
      return base;
    }
  }
  return DEFAULT_LANGUAGE;
}
