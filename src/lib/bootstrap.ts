import { getLocales } from 'expo-localization';
import { colorScheme } from 'nativewind';

import { applyDirection } from '@/lib/direction';
import { initI18n } from '@/lib/i18n';
import { startupLanguage } from '@/lib/i18n/switchLanguage';
import { reportError } from '@/lib/reportError';
import { useSettings } from '@/stores/settings';

let started = false;

/**
 * Runs once when the JavaScript bundle loads, before the first screen renders:
 * picks the language, applies the saved app theme, and fixes the layout direction.
 */
export function bootstrap(): void {
  if (started) {
    return;
  }
  started = true;

  const { language: saved, theme } = useSettings.getState();
  const language = startupLanguage(
    saved,
    getLocales().map((locale) => locale.languageCode),
  );
  initI18n(language);

  colorScheme.set(theme);
  useSettings.subscribe((state, previous) => {
    if (state.theme !== previous.theme) {
      colorScheme.set(state.theme);
    }
  });

  applyDirection(language).catch((error: unknown) => reportError(error, 'direction'));
}
