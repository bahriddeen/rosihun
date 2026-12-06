import { fireEvent, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';
import { DEFAULT_READING, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { ProfileScreen } from '../ProfileScreen';

jest.mock('@/lib/i18n/switchLanguage', () => ({
  switchLanguage: jest.fn(() => Promise.resolve('applied')),
}));
jest.mock('@/lib/sentry', () => ({
  ...jest.requireActual<object>('@/lib/sentry'),
  isProductionBuild: jest.fn(() => false),
}));
jest.mock('expo-linking', () => ({
  ...jest.requireActual<object>('expo-linking'),
  openURL: jest.fn(() => Promise.resolve(true)),
}));

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  profile: ProfileScreen,
  paywall: () => null,
  about: () => null,
  'settings/fonts': () => null,
  'dev/states': () => null,
  'dev/selection': () => null,
};
const open = (contentDb = db) => renderRoutes(routes, { db: contentDb, initialUrl: '/profile' });

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  useSettings.setState({ theme: 'system', reading: DEFAULT_READING });
  jest.mocked(switchLanguage).mockClear();
  jest.mocked(isProductionBuild).mockReturnValue(false);
  jest.mocked(Linking.openURL).mockClear();
});

describe('ProfileScreen', () => {
  test('the week, the App rows with their values, the version; everything labelled', async () => {
    await open();
    expect(await screen.findByText('Haftalik maqsad')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Til, Özbekça' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Şriftlar, Usmon Toha' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ilova mavzusi, Tizim' })).toBeTruthy();
    expect(screen.getByText('Kunlik eslatma')).toBeTruthy();
    expect(screen.getByText('Zaxira nusxa (fayl)')).toBeTruthy();
    expect(screen.getByText(/^· v.+ · internetsiz$/)).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Language opens a sheet; Türkçe switches the language', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Til, Özbekça' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Türkçe' }));
    expect(switchLanguage).toHaveBeenCalledWith('tr');
  });

  test('App theme opens a sheet; Dark is saved', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ilova mavzusi, Tizim' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Töq' }));
    expect(useSettings.getState().theme).toBe('dark');
  });

  test('Fonts opens the Fonts page', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Şriftlar, Usmon Toha' }));
    expect(screen).toHavePathname('/settings/fonts');
  });

  test('Who we are opens the About page', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Biz kimmiz?' }));
    expect(screen).toHavePathname('/about');
  });

  test('the Premium banner opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Premium’ga öting/ }));
    expect(screen).toHavePathname('/paywall');
  });

  test('with Premium the banner is gone', async () => {
    useDevPremium.setState({ enabled: true });
    await open();
    await screen.findByText('Haftalik maqsad');
    expect(screen.queryByText('Premium’ga öting')).toBeNull();
  });

  test('the About page without addresses: no e-mail or Instagram rows', async () => {
    await open();
    await screen.findByText('Haftalik maqsad');
    expect(screen.queryByText('E-poçta')).toBeNull();
  });

  test('test builds show the Premium preview switch and the States preview', async () => {
    await open();
    expect(await screen.findByRole('switch', { name: /Premium’ni sinab köriş/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Holatlar körinişi' }));
    expect(screen).toHavePathname('/dev/states');
  });

  test('test builds open the text-selection test', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Matn belgilaş sinovi' }));
    expect(screen).toHavePathname('/dev/selection');
  });

  test('the production app hides the test rows', async () => {
    jest.mocked(isProductionBuild).mockReturnValue(true);
    await open();
    await screen.findByText('Haftalik maqsad');
    expect(screen.queryByRole('switch', { name: /Premium’ni sinab köriş/ })).toBeNull();
    expect(screen.queryByText('Holatlar körinişi')).toBeNull();
    expect(screen.queryByText('Matn belgilaş sinovi')).toBeNull();
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('ProfileScreen with the real About page', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  test('e-mail and Instagram open the mail app and the profile', async () => {
    if (real === null) throw new Error('no content.db');
    await open(real);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'E-poçta, rosihun.app@gmail.com' }),
    );
    expect(Linking.openURL).toHaveBeenCalledWith('mailto:rosihun.app@gmail.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Instagram, @irshodmadrasasi' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://instagram.com/irshodmadrasasi');
  });
});
