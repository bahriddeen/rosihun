import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { reportError } from '@/lib/reportError';

import { DEFAULT_LANGUAGE, type Language } from './languages';
import ar from './locales/ar.json';
import tr from './locales/tr.json';
import uz from './locales/uz.json';

/** The app's own i18next instance (react-i18next's hooks pick it up via initReactI18next). */
export const i18n = createInstance();

export const resources = {
  uz: { translation: uz },
  tr: { translation: tr },
  ar: { translation: ar },
} as const;

/** Synchronous setup with the bundled translations, so the first screen is already translated. */
export function initI18n(language: Language): void {
  if (i18n.isInitialized) {
    i18n.changeLanguage(language).catch((error: unknown) => reportError(error, 'i18n'));
    return;
  }
  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: language,
      fallbackLng: DEFAULT_LANGUAGE,
      initAsync: false,
      interpolation: { escapeValue: false }, // React already escapes text
    })
    .catch((error: unknown) => reportError(error, 'i18n'));
}
