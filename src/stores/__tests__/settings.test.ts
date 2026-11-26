import { storage } from '@/lib/storage/mmkv';

import { DEFAULT_SETTINGS, sanitizeSettings, useSettings } from '../settings';

describe('sanitizeSettings', () => {
  test('keeps valid values', () => {
    expect(sanitizeSettings({ language: 'ar', theme: 'dark' })).toEqual({
      language: 'ar',
      theme: 'dark',
    });
  });

  test('sanitizes unknown language and theme to the defaults', () => {
    expect(sanitizeSettings({ language: 'ru', theme: 'blue' })).toEqual({
      language: null,
      theme: 'system',
    });
  });

  test('survives garbage instead of crashing', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('corrupted')).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(42)).toEqual(DEFAULT_SETTINGS);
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
    };
    expect(saved.state).toEqual({ language: 'ar', theme: 'dark' });
  });
});
