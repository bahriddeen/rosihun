import {
  applyDirection,
  clearDirectionGuard,
  deviceDirection,
  type DirectionDeps,
  type DirectionResult,
} from '@/lib/direction';
import { useSettings } from '@/stores/settings';

import { i18n } from './index';
import { detectInitialLanguage, type Language } from './languages';

/** The language to start in: the user's saved choice, otherwise the device's language. */
export function startupLanguage(
  saved: Language | null,
  deviceLanguageCodes: readonly (string | null | undefined)[],
): Language {
  return saved ?? detectInitialLanguage(deviceLanguageCodes);
}

/**
 * The user picked a language: save it, translate the UI, and fix the layout direction.
 * Switching to or from Arabic restarts the app once (resolves 'reloading').
 */
export async function switchLanguage(
  language: Language,
  deps: DirectionDeps = deviceDirection,
): Promise<DirectionResult> {
  useSettings.getState().setLanguage(language);
  await i18n.changeLanguage(language);
  clearDirectionGuard(deps);
  return applyDirection(language, deps);
}
