import * as Updates from 'expo-updates';
import { DevSettings, I18nManager } from 'react-native';

import { isRTL, type Language } from '@/lib/i18n/languages';
import { storage } from '@/lib/storage/mmkv';

/**
 * React Native applies right-to-left layout only at startup, so switching between Arabic and
 * the other languages restarts the app once. A guard stops endless restarts if a device
 * refuses the new direction.
 */
export type DirectionDeps = {
  isRTL: () => boolean;
  setRTL: (rtl: boolean) => void;
  reload: () => Promise<void> | void;
  getLastReloadFor: () => string | undefined;
  setLastReloadFor: (language: Language | null) => void;
};

export type DirectionResult = 'unchanged' | 'reloading' | 'gave-up';

const GUARD_KEY = 'direction.lastReloadFor';

export const deviceDirection: DirectionDeps = {
  isRTL: () => I18nManager.isRTL,
  setRTL: (rtl) => {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  },
  // Updates.reloadAsync() is not available in development builds; DevSettings.reload() is.
  reload: () => (__DEV__ ? DevSettings.reload() : Updates.reloadAsync()),
  getLastReloadFor: () => storage.getString(GUARD_KEY),
  setLastReloadFor: (language) => {
    if (language) {
      storage.set(GUARD_KEY, language);
    } else {
      storage.remove(GUARD_KEY);
    }
  },
};

export function needsDirectionChange(currentIsRTL: boolean, language: Language): boolean {
  return currentIsRTL !== isRTL(language);
}

/** Makes the layout direction match the language, restarting the app at most once per attempt. */
export async function applyDirection(
  language: Language,
  deps: DirectionDeps = deviceDirection,
): Promise<DirectionResult> {
  if (!needsDirectionChange(deps.isRTL(), language)) {
    deps.setLastReloadFor(null);
    return 'unchanged';
  }
  if (deps.getLastReloadFor() === language) {
    // We already restarted for this language and the direction still didn't change.
    return 'gave-up';
  }
  deps.setRTL(isRTL(language));
  deps.setLastReloadFor(language);
  await deps.reload();
  return 'reloading';
}

/** When the user picks a language, a previous give-up must not block a fresh attempt. */
export function clearDirectionGuard(deps: DirectionDeps = deviceDirection): void {
  deps.setLastReloadFor(null);
}

/** True while the app is laid out right-to-left (Arabic UI). Read at render time, after startup set it. */
export function isLayoutRTL(): boolean {
  return I18nManager.isRTL;
}
