import { reportError } from '@/lib/reportError';
import { storage } from '@/lib/storage/mmkv';

import {
  DEFAULT_READING,
  DEFAULT_SETTINGS,
  migrateSettings,
  readingFor,
  sanitizeSettings,
  useSettings,
} from '../settings';
import { useDevPremium } from '../devPremium';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

describe('sanitizeSettings', () => {
  test('keeps valid values', () => {
    expect(sanitizeSettings({ language: 'ar', theme: 'dark', onboarded: true })).toMatchObject({
      language: 'ar',
      theme: 'dark',
      onboarded: true,
    });
  });

  test('sanitizes unknown language and theme to the defaults', () => {
    expect(sanitizeSettings({ language: 'ru', theme: 'blue' })).toMatchObject({
      language: null,
      theme: 'system',
      onboarded: false,
    });
  });

  test('reading defaults: out-of-range size and unknown font fall back', () => {
    const { reading } = sanitizeSettings({
      reading: {
        size: 9,
        spacing: 1.5,
        arabicFont: 'comic',
        latinFont: 'inter',
        theme: 'sepia',
        harakat: false,
      },
    });
    expect(reading).toEqual({
      ...DEFAULT_READING,
      latinFont: 'inter',
      theme: 'sepia',
      harakat: false,
    });
  });

  test('per-book overrides keep only known books and valid values', () => {
    const { bookReading } = sanitizeSettings({
      bookReading: {
        lubab: { size: 3, arabicFont: 'amiri', bogus: 1 },
        hidaya: { size: 2 },
        jawhara: 'x',
      },
    });
    expect(bookReading).toEqual({ lubab: { size: 3, arabicFont: 'amiri' } });
  });

  test('survives garbage instead of crashing', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('corrupted')).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(42)).toEqual(DEFAULT_SETTINGS);
  });
});

describe('migrateSettings', () => {
  test('a version 1 install that chose a language skips Welcome', () => {
    expect(migrateSettings({ language: 'ar', theme: 'dark' }, 1)).toMatchObject({
      language: 'ar',
      theme: 'dark',
      onboarded: true,
    });
  });

  test('a version 1 install without a language still sees Welcome', () => {
    expect(migrateSettings({ language: null, theme: 'system' }, 1)).toMatchObject({
      onboarded: false,
    });
  });
});

describe('readingFor', () => {
  test('a book override wins over the defaults', () => {
    const state = {
      ...DEFAULT_SETTINGS,
      reading: { ...DEFAULT_READING, size: 2 },
      bookReading: { lubab: { arabicFont: 'amiri' as const } },
    };
    expect(readingFor(state, 'lubab')).toEqual({
      ...DEFAULT_READING,
      size: 2,
      arabicFont: 'amiri',
    });
    expect(readingFor(state, 'quduri')).toEqual({ ...DEFAULT_READING, size: 2 });
  });
});

describe('useSettings', () => {
  test('starts with no chosen language and the system theme', () => {
    expect(useSettings.getState().language).toBeNull();
    expect(useSettings.getState().theme).toBe('system');
  });

  test('persists changes to on-device storage', () => {
    useSettings.getState().setLanguage('ar');
    useSettings.getState().setTheme('dark');

    const saved = JSON.parse(storage.getString('settings') ?? '{}') as {
      state?: { language?: string; theme?: string };
      version?: number;
    };
    expect(saved.state).toMatchObject({ language: 'ar', theme: 'dark' });
    expect(saved.version).toBe(2);
  });

  test('reading setters', () => {
    useSettings.getState().setReadingDefault('size', 3);
    useSettings.getState().setBookReading('lubab', 'theme', 'sepia');
    expect(readingFor(useSettings.getState(), 'lubab')).toMatchObject({ size: 3, theme: 'sepia' });
    useSettings.getState().resetBookReading('lubab');
    expect(useSettings.getState().bookReading.lubab).toBeUndefined();
    useSettings.getState().setOnboarded();
    expect(useSettings.getState().onboarded).toBe(true);
  });
});

describe('damaged saved settings', () => {
  test('are reported (owner rule 5), not silently replaced by the defaults', async () => {
    storage.set('settings', '{not json');
    await useSettings.persist.rehydrate();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'settings.hydrate');
  });

  test('the Premium preview switch too', async () => {
    storage.set('dev-premium', '{not json');
    await useDevPremium.persist.rehydrate();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'devPremium.hydrate');
  });
});
