import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isLanguage, type Language } from '@/lib/i18n/languages';
import { zustandStorage } from '@/lib/storage/mmkv';
import type { ThemePreference } from '@/theme/tokens';

export type SettingsValues = {
  /** null until the user picks a language on the Welcome screen (Phase 2). */
  language: Language | null;
  theme: ThemePreference;
};

export type SettingsState = SettingsValues & {
  setLanguage: (language: Language) => void;
  setTheme: (theme: ThemePreference) => void;
};

export const DEFAULT_SETTINGS: SettingsValues = { language: null, theme: 'system' };

const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/**
 * Stored settings may come from an older or newer app version, or be corrupted.
 * Anything unrecognised falls back to the defaults instead of crashing the app.
 */
export function sanitizeSettings(raw: unknown): SettingsValues {
  if (typeof raw !== 'object' || raw === null) {
    return { ...DEFAULT_SETTINGS };
  }
  const record = raw as Record<string, unknown>;
  return {
    language: isLanguage(record.language) ? record.language : DEFAULT_SETTINGS.language,
    theme: isThemePreference(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
  };
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'settings',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ language, theme }): SettingsValues => ({ language, theme }),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
