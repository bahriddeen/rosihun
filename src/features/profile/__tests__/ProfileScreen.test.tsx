import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { Alert, type AlertButton } from 'react-native';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { isProductionBuild } from '@/lib/sentry';
import { startPurchases } from '@/features/premium/purchases';
import { useDevPremium } from '@/stores/devPremium';
import { usePremiumStore } from '@/stores/premium';
import { DEFAULT_READING, useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { customerInfo, fakeStore } from '@/test-utils/purchases';
import { memoryUserDb } from '@/test-utils/userDb';
import { localDay } from '@/db/localDay';
import { savePosition } from '@/db/progress';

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
  licences: () => null,
  'dev/states': () => null,
  history: () => null,
};
const open = (contentDb = db) => renderRoutes(routes, { db: contentDb, initialUrl: '/profile' });

let stopPurchases = () => {};
afterEach(() => {
  stopPurchases();
  stopPurchases = () => {};
  usePremiumStore.setState({ unlocked: false });
});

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

  test('the week: days active, today marked, lessons read; Results history opens', async () => {
    const userDb = await memoryUserDb();
    await userDb.run('INSERT INTO activity_days (day, reading_ms) VALUES (?, 130000)', [
      localDay(Date.now()),
    ]);
    const position = { bookId: 'quduri' as const, paragraphId: null, offset: 0 };
    await savePosition(userDb, { ...position, chapterId: 'c1', progress: 0.96 });
    await savePosition(userDb, { ...position, chapterId: 'c2', progress: 0.94 });
    await renderRoutes(routes, { db, userDb, initialUrl: '/profile' });
    expect(await screen.findByText('1 / 5 kun')).toBeTruthy();
    expect(screen.getByLabelText('1 dars öqildi')).toBeTruthy();
    expect(screen.getByLabelText(/, bugun, faol$/)).toBeTruthy();
    expect(screen.getByLabelText('1 kun ketma-ket')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Natijalar tarixi' }));
    expect(screen).toHavePathname('/history');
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

  test('Backup (file) opens the backup sheet', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Zaxira nusxa (fayl)' }));
    expect(screen.getByRole('button', { name: 'Zaxira nusxa oliş' })).toBeTruthy();
  });

  test('Data → Anonymous statistics: a switch, on by default, that turns them off and on', async () => {
    useSettings.setState({ analytics: true });
    await open();
    const toggle = await screen.findByRole('switch', { name: 'Anonim statistika' });
    expect(toggle).toBeChecked();
    await fireEvent(toggle, 'valueChange', false);
    expect(useSettings.getState().analytics).toBe(false);
    await fireEvent(toggle, 'valueChange', true);
    expect(useSettings.getState().analytics).toBe(true);
  });

  test('Anonymous statistics in Turkish and Arabic', async () => {
    await renderRoutes(routes, { db, initialUrl: '/profile', language: 'tr' });
    expect(await screen.findByRole('switch', { name: 'Anonim istatistik' })).toBeTruthy();
    await screen.unmount();
    await renderRoutes(routes, { db, initialUrl: '/profile', language: 'ar' });
    expect(await screen.findByRole('switch', { name: 'إحصاءات مجهولة الهوية' })).toBeTruthy();
  });

  test('the intro sound switch is on by default and turns the sound off and on', async () => {
    await open();
    const toggle = await screen.findByRole('switch', { name: 'Kiriş ovozi' });
    expect(toggle).toBeChecked();
    expect(screen.queryByLabelText(/Kiriş ovozi.*Tez orada/)).toBeNull();
    await fireEvent(toggle, 'valueChange', false);
    expect(useSettings.getState().introSound).toBe(false);
    await fireEvent(toggle, 'valueChange', true);
    expect(useSettings.getState().introSound).toBe(true);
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

  test('Licences opens the Licences page (L5)', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Litsenziyalar' }));
    expect(screen).toHavePathname('/licences');
  });

  test('Privacy policy opens the public page in the browser', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Maxfiylik siyosati' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://sites.google.com/view/rosihun');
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

  test('Restore purchase in a build without purchases: says they come in the next version', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Xaridni tiklaş' }));
    expect(await screen.findByText('Xaridlar keyingi versiyada yoqiladi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Restore purchase: nothing found says so; found opens Premium', async () => {
    const store = fakeStore();
    stopPurchases = startPurchases({ client: store.client, key: 'test_key' });
    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(false));
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Xaridni tiklaş' }));
    expect(await screen.findByText(/^Premium xaridi topilmadi/)).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Yopiş' })[0]!);

    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(true));
    await fireEvent.press(screen.getByRole('button', { name: 'Xaridni tiklaş' }));
    expect(await screen.findByText('Premium oçildi')).toBeTruthy();
    expect(usePremiumStore.getState().unlocked).toBe(true);
  });

  test('test builds: the content version, and Delete my data asks, then empties user.db', async () => {
    const userDb = await memoryUserDb();
    await userDb.run('INSERT INTO activity_days (day, reading_ms) VALUES (?, 1000)', [
      '2026-12-01',
    ]);
    await userDb.run(
      "INSERT INTO exercise_results (chapter, exercise, best, last, updated_at) VALUES ('zakat', 'rulings', 5, 5, 1)",
      [],
    );
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderRoutes(routes, { db, userDb, initialUrl: '/profile' });
    expect(await screen.findByText('Kontent versiyasi')).toBeTruthy();
    expect(screen.getByText(/^[0-9a-f]{16}$/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Ma’lumotlarimni öçiriş' }));
    expect(alert).toHaveBeenCalledWith(
      'Barça ma’lumotlar öçirilsinmi?',
      expect.stringMatching(/^Izohlar, belgilar/),
      expect.any(Array),
    );
    const buttons = alert.mock.calls[0]?.[2] as AlertButton[];
    expect(await userDb.first('SELECT COUNT(*) AS n FROM activity_days', [])).toEqual({ n: 1 });
    await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
    expect(await userDb.first('SELECT COUNT(*) AS n FROM activity_days', [])).toEqual({ n: 0 });
    expect(await userDb.first('SELECT COUNT(*) AS n FROM exercise_results', [])).toEqual({ n: 0 });
    expect(await screen.findByText('Ma’lumotlar öçirildi')).toBeTruthy();
    alert.mockRestore();
  });

  test('test builds show the Premium preview switch and the States preview', async () => {
    await open();
    expect(await screen.findByRole('switch', { name: /Premium’ni sinab köriş/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Holatlar körinişi' }));
    expect(screen).toHavePathname('/dev/states');
  });

  test('the production app hides the test rows', async () => {
    jest.mocked(isProductionBuild).mockReturnValue(true);
    await open();
    await screen.findByText('Haftalik maqsad');
    expect(screen.queryByRole('switch', { name: /Premium’ni sinab köriş/ })).toBeNull();
    expect(screen.queryByText('Holatlar körinişi')).toBeNull();
    expect(screen.queryByText('Matn belgilaş sinovi')).toBeNull();
    expect(screen.queryByText('Kontent versiyasi')).toBeNull();
    expect(screen.queryByText('Ma’lumotlarimni öçiriş')).toBeNull();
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
