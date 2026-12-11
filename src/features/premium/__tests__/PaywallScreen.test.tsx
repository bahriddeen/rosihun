import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { usePremiumStore } from '@/stores/premium';
import {
  customerInfo,
  fakeStore,
  lifetimePackage,
  offerings,
  storeError,
} from '@/test-utils/purchases';
import { Databases } from '@/test-utils/render';
import { renderRoutes } from '@/test-utils/router';

import { TablesScreen } from '../../fiqh/TablesScreen';
import { PaywallScreen } from '../PaywallScreen';
import { startPurchases } from '../purchases';

jest.mock('expo-linking', () => ({
  ...jest.requireActual<object>('expo-linking'),
  openURL: jest.fn(() => Promise.resolve(true)),
}));

const db = fixtureContentDb();
afterAll(() => db.close());

const open = (url: string) =>
  renderRoutes({ index: () => null, paywall: PaywallScreen }, { db, initialUrl: url });

let stop = () => {};
beforeEach(() => {
  clearContentQueryCache();
  usePremiumStore.setState({ unlocked: false });
});
afterEach(() => {
  stop();
  stop = () => {};
});

/** RevenueCat started with a stand-in that sells Premium for 49 000 so‘m. */
function withStore() {
  const store = fakeStore();
  const pkg = lifetimePackage('49 000 so‘m');
  store.client.getOfferings.mockResolvedValue(offerings([pkg], pkg));
  stop = startPurchases({ client: store.client, key: 'test_key' });
  return { ...store, pkg };
}
const buyButton = () => screen.getByRole('button', { name: 'Umrbod oçiş' });

describe('PaywallScreen', () => {
  test('for al-Jawhara: names the book, one lifetime plan, Buy not yet possible; labelled', async () => {
    await open('/paywall?item=book:jawhara');
    expect(
      await screen.findByText('«jawhara uz» kitobi va uning testlari Premium tarkibida'),
    ).toBeTruthy();
    expect(screen.getByText('Barça kitob va testlarni oçing')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByRole('radio', { name: /Umrbod/ })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Umrbod oçiş' })).toBeDisabled();
    expect(screen.getByText('Xaridlar keyingi versiyada yoqiladi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Privacy opens the public page; Terms is still to come', async () => {
    await open('/paywall?item=book:jawhara');
    await fireEvent.press(await screen.findByRole('link', { name: 'Maxfiylik' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://sites.google.com/view/rosihun');
    expect(screen.getByLabelText('Şartlar, tez orada')).toBeTruthy();
  });

  test('a fiqh chapter', async () => {
    await open('/paywall?item=fiqh:najasat');
    expect(await screen.findByText('«Najosatlar bobi» Premium tarkibida')).toBeTruthy();
  });

  test('a test volume', async () => {
    await open('/paywall?item=volume:2');
    expect(await screen.findByText('2-jild testlari Premium tarkibida')).toBeTruthy();
  });

  test.each(['/paywall', '/paywall?item=book:nope'])(
    '%s: only the general headline',
    async (url) => {
      await open(url);
      expect(await screen.findByText('Barça kitob va testlarni oçing')).toBeTruthy();
      expect(screen.queryByText(/Premium tarkibida/)).toBeNull();
    },
  );

  test('purchases set up: the store’s price, Buy and Restore enabled; labelled', async () => {
    withStore();
    await open('/paywall?item=volume:2');
    expect(await screen.findByText('49 000 so‘m')).toBeTruthy();
    expect(buyButton()).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Xaridni tiklaş' })).toBeEnabled();
    expect(screen.queryByText('Xaridlar keyingi versiyada yoqiladi')).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('while the price loads: "…", Buy waits', async () => {
    const store = withStore();
    store.client.getOfferings.mockReturnValue(new Promise(() => {}));
    await open('/paywall');
    expect(await screen.findByText('…')).toBeTruthy();
    expect(buyButton()).toBeDisabled();
  });

  test('offline: no price, the reason, and Try again loads it', async () => {
    const store = withStore();
    store.client.getOfferings.mockRejectedValueOnce(storeError('35'));
    await open('/paywall');
    expect(await screen.findByText('Narxni köriş uçun internetga ulaning')).toBeTruthy();
    expect(screen.getByText('—')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Qayta urinib köriş' }));
    expect(await screen.findByText('49 000 so‘m')).toBeTruthy();
  });

  test('Buy → bought: "Premium is open", Continue closes', async () => {
    const store = withStore();
    store.client.purchasePackage.mockResolvedValue({
      customerInfo: customerInfo(true),
      productIdentifier: 'premium_lifetime',
    });
    await open('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(buyButton());
    expect(store.client.purchasePackage).toHaveBeenCalledWith(store.pkg);
    expect(await screen.findByText('Premium oçildi')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Umrbod oçiş' })).toBeNull();
    expectEveryPressableLabelled(screen);
    await fireEvent.press(screen.getByRole('button', { name: 'Davom etiş' }));
    expect(screen).toHavePathname('/');
  });

  test.each([
    ['20', 'Tölov kutilmoqda. U amalga oşgaç, Premium özi oçiladi.'],
    ['10', 'Internet aloqasi yöq. Ulanib, qayta urinib köring.'],
    ['3', 'Bu qurilmada xaridlarga ruxsat yöq (masalan, ota-ona sozlamalari).'],
    ['2', 'Xarid amalga oşmadi. Qayta urinib köring.'],
  ])('store error %s: says so, the offer stays', async (code, message) => {
    const store = withStore();
    store.client.purchasePackage.mockRejectedValue(storeError(code));
    await open('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(buyButton());
    expect(await screen.findByText(message)).toBeTruthy();
    expect(buyButton()).toBeEnabled();
  });

  test('cancelled: no message, the offer stays', async () => {
    const store = withStore();
    store.client.purchasePackage.mockRejectedValue(storeError('1'));
    await open('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(buyButton());
    expect(buyButton()).toBeEnabled();
    expect(screen.queryByText(/Qayta urinib/)).toBeNull();
  });

  test('a pending payment completing while the paywall is open: "Premium is open"', async () => {
    const store = withStore();
    store.client.purchasePackage.mockRejectedValue(storeError('20'));
    await open('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(buyButton());
    await screen.findByText(/Tölov kutilmoqda/);
    await act(async () => store.push(customerInfo(true)));
    expect(await screen.findByText('Premium oçildi')).toBeTruthy();
  });

  test('Restore: found → "Premium is open"; nothing → says so', async () => {
    const store = withStore();
    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(false));
    await open('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(screen.getByRole('button', { name: 'Xaridni tiklaş' }));
    expect(
      await screen.findByText(
        'Premium xaridi topilmadi. Telefonda u sotib olingan hisob oçiq ekanini tekşiring.',
      ),
    ).toBeTruthy();
    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(true));
    await fireEvent.press(screen.getByRole('button', { name: 'Xaridni tiklaş' }));
    expect(await screen.findByText('Premium oçildi')).toBeTruthy();
  });

  test('already Premium: "Premium is open" instead of the offer', async () => {
    usePremiumStore.setState({ unlocked: true });
    await open('/paywall?item=volume:2');
    expect(await screen.findByText('Premium oçildi')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Umrbod oçiş' })).toBeNull();
  });

  test('a locked fiqh chapter opens right after buying, with no restart', async () => {
    const store = withStore();
    store.client.purchasePackage.mockResolvedValue({
      customerInfo: customerInfo(true),
      productIdentifier: 'premium_lifetime',
    });
    const StackLayout = () => (
      <Databases db={db}>
        <Stack screenOptions={{ headerShown: false }} />
      </Databases>
    );
    await renderRoutes(
      {
        _layout: StackLayout,
        index: () => null,
        paywall: PaywallScreen,
        'fiqh/[chapter]/index': () => null,
        'fiqh/[chapter]/tables': TablesScreen,
      },
      { db, initialUrl: '/fiqh/najasat/tables' },
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHavePathname('/paywall');
    await screen.findByText('49 000 so‘m');
    await fireEvent.press(buyButton());
    await fireEvent.press(await screen.findByRole('button', { name: 'Davom etiş' }));
    expect(screen).toHavePathname('/fiqh/najasat/tables');
    expect(screen.queryByText('Premium bilan oçiladi')).toBeNull();
  });

  test('Close goes home when there is nothing to go back to', async () => {
    await open('/paywall');
    await fireEvent.press(await screen.findByRole('button', { name: 'Yopiş' }));
    expect(screen).toHavePathname('/');
  });
});
