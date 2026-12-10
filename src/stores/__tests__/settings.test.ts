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

describe('intro sound', () => {
  test('on by default (PLAN.md §8 Q12)', () => {
    expect(DEFAULT_SETTINGS.introSound).toBe(true);
    expect(sanitizeSettings({}).introSound).toBe(true);
  });

  test('keeps a switched-off intro sound; a damaged value falls back to on', () => {
    expect(sanitizeSettings({ introSound: false }).introSound).toBe(false);
    expect(sanitizeSettings({ introSound: 'off' }).introSound).toBe(true);
  });
});

describe('reminder and analytics', () => {
  test('default: no reminder, analytics on', () => {
    expect(DEFAULT_SETTINGS.reminder).toBeNull();
    expect(DEFAULT_SETTINGS.analytics).toBe(true);
    expect(sanitizeSettings({})).toMatchObject({ reminder: null, analytics: true });
  });

  test('keeps a valid reminder time and a switched-off analytics', () => {
    expect(sanitizeSettings({ reminder: { hour: 20, minute: 0 }, analytics: false })).toMatchObject(
      { reminder: { hour: 20, minute: 0 }, analytics: false },
    );
  });

  test.each([
    [{ hour: 24, minute: 0 }],
    [{ hour: 7.5, minute: 0 }],
    [{ hour: 7, minute: 60 }],
    [{ hour: -1, minute: 0 }],
    ['20:00'],
    [{ hour: '20', minute: 0 }],
  ])('a damaged reminder %j falls back to none', (reminder) => {
    expect(sanitizeSettings({ reminder }).reminder).toBeNull();
  });

  test('a damaged analytics value falls back to on', () => {
    expect(sanitizeSettings({ analytics: 'no' }).analytics).toBe(true);
  });

  test('the setters are saved on the device', () => {
    useSettings.getState().setReminder({ hour: 7, minute: 30 });
    useSettings.getState().setAnalytics(false);
    const saved = JSON.parse(storage.getString('settings') ?? '{}') as {
      state?: Record<string, unknown>;
    };
    expect(saved.state).toMatchObject({ reminder: { hour: 7, minute: 30 }, analytics: false });
    useSettings.getState().setReminder(null);
    useSettings.getState().setAnalytics(true);
    expect(useSettings.getState()).toMatchObject({ reminder: null, analytics: true });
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
