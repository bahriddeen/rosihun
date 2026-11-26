import type { DirectionDeps } from '@/lib/direction';
import { useSettings } from '@/stores/settings';

import { i18n, initI18n } from '../index';
import { startupLanguage, switchLanguage } from '../switchLanguage';

function fakeLtrDevice(initialGuard?: string) {
  let lastReloadFor = initialGuard;
  const deps: DirectionDeps = {
    isRTL: () => false,
    setRTL: () => {},
    reload: () => {},
    getLastReloadFor: () => lastReloadFor,
    setLastReloadFor: (language) => {
      lastReloadFor = language ?? undefined;
    },
  };
  return deps;
}

describe('startupLanguage', () => {
  test("the user's saved choice wins over the device language", () => {
    expect(startupLanguage('tr', ['ar'])).toBe('tr');
  });

  test('without a saved choice, the device language decides', () => {
    expect(startupLanguage(null, ['ar', 'en'])).toBe('ar');
    expect(startupLanguage(null, ['ru'])).toBe('uz');
  });
});

describe('switchLanguage', () => {
  beforeAll(() => initI18n('uz'));

  test('saves the choice, translates the UI and restarts into right-to-left for Arabic', async () => {
    await expect(switchLanguage('ar', fakeLtrDevice())).resolves.toBe('reloading');
    expect(useSettings.getState().language).toBe('ar');
    expect(i18n.language).toBe('ar');
    expect(i18n.t('tabs.home')).toBe('الرئيسية');
  });

  test('switching between left-to-right languages needs no restart', async () => {
    await expect(switchLanguage('tr', fakeLtrDevice())).resolves.toBe('unchanged');
    expect(i18n.t('tabs.home')).toBe('Ana Sayfa');
  });

  test('an explicit choice retries even after an earlier give-up', async () => {
    await expect(switchLanguage('ar', fakeLtrDevice('ar'))).resolves.toBe('reloading');
  });
});
