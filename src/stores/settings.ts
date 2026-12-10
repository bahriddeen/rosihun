import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { BookIdSchema, type BookId } from '@/content/schema/book';
import { isLanguage, type Language } from '@/lib/i18n/languages';
import { reportError } from '@/lib/reportError';
import { zustandStorage } from '@/lib/storage/mmkv';
import { ARABIC_FONTS, LATIN_FONTS, type ArabicFont, type LatinFont } from '@/theme/fonts';
import type { ReaderTheme } from '@/theme/reader';
import type { ThemePreference } from '@/theme/tokens';

/** How the reader shows text. One set of defaults, and optional changes per book. */
export type ReadingDefaults = {
  arabicFont: ArabicFont;
  latinFont: LatinFont;
  /** Step of READER_SIZES (0–5); 1 = 17 px Latin / 20 px Arabic, the Typography default. */
  size: number;
  /** Step of READER_SPACING (0–2). */
  spacing: number;
  /** Page colour; null = follow the app theme (light or dark) until the reader picks one. */
  theme: ReaderTheme | null;
  /** Show the Arabic vowel marks. */
  harakat: boolean;
};

/** The daily reminder's time on the phone's clock. */
export type ReminderTime = { hour: number; minute: number };

export type SettingsValues = {
  /** null until the user picks a language on the Welcome screen. */
  language: Language | null;
  theme: ThemePreference;
  /** false until Welcome is finished; existing installs from version 1 count as onboarded. */
  onboarded: boolean;
  reading: ReadingDefaults;
  bookReading: Partial<Record<BookId, Partial<ReadingDefaults>>>;
  /** null = no daily reminder (the default until the user picks a time). */
  reminder: ReminderTime | null;
  /** Anonymous usage counts; on by default, the user can switch them off (PLAN.md §6). */
  analytics: boolean;
  /** The short sound when the app opens; on by default (PLAN.md §8 Q12). */
  introSound: boolean;
};

export type SettingsState = SettingsValues & {
  setLanguage: (language: Language) => void;
  setTheme: (theme: ThemePreference) => void;
  setOnboarded: () => void;
  setReadingDefault: <K extends keyof ReadingDefaults>(key: K, value: ReadingDefaults[K]) => void;
  setBookReading: <K extends keyof ReadingDefaults>(
    bookId: BookId,
    key: K,
    value: ReadingDefaults[K],
  ) => void;
  resetBookReading: (bookId: BookId) => void;
  setReminder: (time: ReminderTime | null) => void;
  setAnalytics: (on: boolean) => void;
  setIntroSound: (on: boolean) => void;
};

export const DEFAULT_READING: ReadingDefaults = {
  arabicFont: 'uthman',
  latinFont: 'notoSerif',
  size: 1,
  spacing: 1,
  theme: null,
  harakat: true,
};

export const DEFAULT_SETTINGS: SettingsValues = {
  language: null,
  theme: 'system',
  onboarded: false,
  reading: DEFAULT_READING,
  bookReading: {},
  reminder: null,
  analytics: true,
  introSound: true,
};

const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const READER_THEMES: readonly ReaderTheme[] = ['light', 'sepia', 'dark'];

const oneOf =
  <T extends string>(values: readonly T[]) =>
  (value: unknown): value is T =>
    typeof value === 'string' && (values as readonly string[]).includes(value);
const isThemePreference = oneOf(THEME_PREFERENCES);
const isStep =
  (max: number) =>
  (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

/** Each reading setting with the check its stored value must pass. */
const READING_CHECKS: {
  [K in keyof ReadingDefaults]: (value: unknown) => value is ReadingDefaults[K];
} = {
  arabicFont: oneOf(ARABIC_FONTS),
  latinFont: oneOf(LATIN_FONTS),
  size: isStep(5),
  spacing: isStep(2),
  theme: (value): value is ReaderTheme | null => value === null || oneOf(READER_THEMES)(value),
  harakat: (value): value is boolean => typeof value === 'boolean',
};
const READING_KEYS = Object.keys(READING_CHECKS) as (keyof ReadingDefaults)[];

const isWhole = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/** Only the valid reading settings in `raw` (unknown keys and bad values dropped). */
function sanitizeReadingOverrides(raw: unknown): Partial<ReadingDefaults> {
  const record = asRecord(raw);
  const result: Partial<Record<keyof ReadingDefaults, unknown>> = {};
  for (const key of READING_KEYS) {
    if (key in record && READING_CHECKS[key](record[key])) result[key] = record[key];
  }
  return result as Partial<ReadingDefaults>;
}

function sanitizeReminder(raw: unknown): ReminderTime | null {
  const { hour, minute } = asRecord(raw);
  return isWhole(hour, 23) && isWhole(minute, 59) ? { hour, minute } : null;
}

/**
 * Stored settings may come from an older or newer app version, or be corrupted.
 * Anything unrecognised falls back to the defaults instead of crashing the app.
 */
export function sanitizeSettings(raw: unknown): SettingsValues {
  const record = asRecord(raw);
  const bookReading: SettingsValues['bookReading'] = {};
  for (const [bookId, overrides] of Object.entries(asRecord(record.bookReading))) {
    const clean = sanitizeReadingOverrides(overrides);
    if (BookIdSchema.safeParse(bookId).success && Object.keys(clean).length > 0) {
      bookReading[bookId as BookId] = clean;
    }
  }
  return {
    language: isLanguage(record.language) ? record.language : DEFAULT_SETTINGS.language,
    theme: isThemePreference(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
    onboarded: record.onboarded === true,
    reading: { ...DEFAULT_READING, ...sanitizeReadingOverrides(record.reading) },
    bookReading,
    reminder: sanitizeReminder(record.reminder),
    analytics:
      typeof record.analytics === 'boolean' ? record.analytics : DEFAULT_SETTINGS.analytics,
    introSound:
      typeof record.introSound === 'boolean' ? record.introSound : DEFAULT_SETTINGS.introSound,
  };
}

/** Version 1 (Phase 0–1) stored only language and theme; someone who chose a language has used the app. */
export function migrateSettings(persisted: unknown, version: number): SettingsValues {
  const settings = sanitizeSettings(persisted);
  if (version < 2 && settings.language !== null) settings.onboarded = true;
  return settings;
}

/** The reading settings for one book: its own changes over the defaults. */
export function readingFor(
  state: Pick<SettingsValues, 'reading' | 'bookReading'>,
  bookId: BookId,
): ReadingDefaults {
  return { ...state.reading, ...state.bookReading[bookId] };
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setOnboarded: () => set({ onboarded: true }),
      setReadingDefault: (key, value) =>
        set((state) => ({ reading: { ...state.reading, [key]: value } })),
      setBookReading: (bookId, key, value) =>
        set((state) => ({
          bookReading: {
            ...state.bookReading,
            [bookId]: { ...state.bookReading[bookId], [key]: value },
          },
        })),
      resetBookReading: (bookId) =>
        set((state) => {
          const { [bookId]: _removed, ...rest } = state.bookReading;
          return { bookReading: rest };
        }),
      setReminder: (reminder) => set({ reminder }),
      setAnalytics: (analytics) => set({ analytics }),
      setIntroSound: (introSound) => set({ introSound }),
    }),
    {
      name: 'settings',
      version: 2,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({
        language,
        theme,
        onboarded,
        reading,
        bookReading,
        reminder,
        analytics,
        introSound,
      }): SettingsValues => ({
        language,
        theme,
        onboarded,
        reading,
        bookReading,
        reminder,
        analytics,
        introSound,
      }),
      migrate: (persisted, version) => migrateSettings(persisted, version),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
      // Damaged saved settings leave the defaults in place: say so.
      onRehydrateStorage: () => (_state, error) => {
        if (error) reportError(error, 'settings.hydrate');
      },
    },
  ),
);
