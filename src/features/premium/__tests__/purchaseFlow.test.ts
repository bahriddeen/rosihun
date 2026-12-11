import type { CustomerInfo, MakePurchaseResult } from 'react-native-purchases';

import * as analytics from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';
import { usePremiumStore } from '@/stores/premium';
import {
  customerInfo,
  fakeStore,
  lifetimePackage,
  offerings,
  storeError,
} from '@/test-utils/purchases';

import { buyPremium, loadOffer, restorePremium } from '../purchases';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

const bought = (premium = true) =>
  ({
    customerInfo: customerInfo(premium),
    productIdentifier: 'premium_lifetime',
  }) as MakePurchaseResult;

let track: jest.SpyInstance;
beforeEach(() => {
  usePremiumStore.setState({ unlocked: false });
  jest.mocked(reportError).mockClear();
  track = jest.spyOn(analytics, 'track').mockImplementation(() => undefined);
});
afterEach(() => track.mockRestore());

describe('loadOffer', () => {
  test('the lifetime package with the store’s price text', async () => {
    const store = fakeStore();
    const pkg = lifetimePackage('49 000 so‘m');
    store.client.getOfferings.mockResolvedValue(offerings([pkg], pkg));
    expect(await loadOffer(store.client)).toEqual({ kind: 'ready', price: '49 000 so‘m', pkg });
  });

  test('without a lifetime slot, the package whose product is premium_lifetime', async () => {
    const store = fakeStore();
    const other = lifetimePackage('1 TL', 'something_else');
    const pkg = lifetimePackage('99 TL');
    store.client.getOfferings.mockResolvedValue(offerings([other, pkg]));
    expect(await loadOffer(store.client)).toMatchObject({ kind: 'ready', price: '99 TL' });
  });

  test('purchases not set up in this build', async () => {
    expect(await loadOffer(null)).toEqual({ kind: 'notSetUp' });
  });

  test('offline: unavailable, not reported', async () => {
    const store = fakeStore();
    store.client.getOfferings.mockRejectedValue(storeError('10'));
    expect(await loadOffer(store.client)).toEqual({ kind: 'unavailable', offline: true });
    expect(reportError).not.toHaveBeenCalled();
  });

  test('no Premium product in the offering: unavailable and reported', async () => {
    const store = fakeStore();
    store.client.getOfferings.mockResolvedValue(offerings([]));
    expect(await loadOffer(store.client)).toEqual({ kind: 'unavailable', offline: false });
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'premium.offer');
  });
});

describe('buyPremium', () => {
  const pkg = lifetimePackage();

  test('bought: Premium opens, one event', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockResolvedValue(bought());
    expect(await buyPremium(pkg, store.client)).toBe('bought');
    expect(store.client.purchasePackage).toHaveBeenCalledWith(pkg);
    expect(usePremiumStore.getState().unlocked).toBe(true);
    expect(track.mock.calls).toEqual([['premium_purchase', { result: 'bought' }]]);
  });

  test.each([
    ['1', 'cancelled'],
    ['20', 'pending'],
    ['10', 'offline'],
    ['35', 'offline'],
    ['3', 'notAllowed'],
  ])('store error %s: %s, not reported', async (code, outcome) => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValue(storeError(code));
    expect(await buyPremium(pkg, store.client)).toBe(outcome);
    expect(usePremiumStore.getState().unlocked).toBe(false);
    expect(reportError).not.toHaveBeenCalled();
  });

  test('a cancel is no finished action: no event; a pending payment is one', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValueOnce(storeError('1'));
    await buyPremium(pkg, store.client);
    expect(track).not.toHaveBeenCalled();
    store.client.purchasePackage.mockRejectedValueOnce(storeError('20'));
    await buyPremium(pkg, store.client);
    expect(track.mock.calls).toEqual([['premium_purchase', { result: 'pending' }]]);
  });

  test('already bought on this store account: restored instead', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValue(storeError('6'));
    store.client.restorePurchases.mockResolvedValue(customerInfo(true));
    expect(await buyPremium(pkg, store.client)).toBe('bought');
    expect(usePremiumStore.getState().unlocked).toBe(true);
  });

  test('already bought, one event only (the purchase, not also a restore)', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValue(storeError('6'));
    store.client.restorePurchases.mockResolvedValue(customerInfo(true));
    await buyPremium(pkg, store.client);
    expect(track.mock.calls).toEqual([['premium_purchase', { result: 'bought' }]]);
  });

  test('already bought but offline for the restore: offline', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValue(storeError('6'));
    store.client.restorePurchases.mockRejectedValue(storeError('10'));
    expect(await buyPremium(pkg, store.client)).toBe('offline');
    expect(reportError).not.toHaveBeenCalled();
  });

  test('already bought but the restore finds nothing: failed and reported', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockRejectedValue(storeError('6'));
    store.client.restorePurchases.mockResolvedValue(customerInfo(false));
    expect(await buyPremium(pkg, store.client)).toBe('failed');
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'premium.buy');
  });

  test('anything else: failed and reported', async () => {
    const store = fakeStore();
    const broken = storeError('2');
    store.client.purchasePackage.mockRejectedValue(broken);
    expect(await buyPremium(pkg, store.client)).toBe('failed');
    expect(reportError).toHaveBeenCalledWith(broken, 'premium.buy');
    expect(track.mock.calls).toEqual([['premium_purchase', { result: 'failed' }]]);
  });

  test('paid but no premium entitlement (a dashboard mistake): failed and reported', async () => {
    const store = fakeStore();
    store.client.purchasePackage.mockResolvedValue(bought(false));
    expect(await buyPremium(pkg, store.client)).toBe('failed');
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'premium.buy');
  });

  test('two quick taps: one store purchase', async () => {
    const store = fakeStore();
    let finish = (_: MakePurchaseResult) => {};
    store.client.purchasePackage.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const first = buyPremium(pkg, store.client);
    const second = buyPremium(pkg, store.client);
    finish(bought());
    expect(await Promise.all([first, second])).toEqual(['bought', 'bought']);
    expect(store.client.purchasePackage).toHaveBeenCalledTimes(1);
  });
});

describe('restorePremium', () => {
  test('found: Premium opens; nothing: stays locked; each one event', async () => {
    const store = fakeStore();
    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(true));
    expect(await restorePremium(store.client)).toBe('restored');
    expect(usePremiumStore.getState().unlocked).toBe(true);
    store.client.restorePurchases.mockResolvedValueOnce(customerInfo(false));
    expect(await restorePremium(store.client)).toBe('nothing');
    expect(usePremiumStore.getState().unlocked).toBe(false);
    expect(track.mock.calls).toEqual([
      ['premium_restore', { found: true }],
      ['premium_restore', { found: false }],
    ]);
  });

  test('not set up, offline, failed', async () => {
    expect(await restorePremium(null)).toBe('notSetUp');
    const store = fakeStore();
    store.client.restorePurchases.mockRejectedValueOnce(storeError('35'));
    expect(await restorePremium(store.client)).toBe('offline');
    expect(reportError).not.toHaveBeenCalled();
    const broken = storeError('2');
    store.client.restorePurchases.mockRejectedValueOnce(broken);
    expect(await restorePremium(store.client)).toBe('failed');
    expect(reportError).toHaveBeenCalledWith(broken, 'premium.restore');
  });

  test('two quick taps: one store restore', async () => {
    const store = fakeStore();
    let finish = (_: CustomerInfo) => {};
    store.client.restorePurchases.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const both = Promise.all([restorePremium(store.client), restorePremium(store.client)]);
    finish(customerInfo(true));
    expect(await both).toEqual(['restored', 'restored']);
    expect(store.client.restorePurchases).toHaveBeenCalledTimes(1);
  });
});
