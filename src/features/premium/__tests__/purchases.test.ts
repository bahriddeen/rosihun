import type { CustomerInfo } from 'react-native-purchases';

import { reportError } from '@/lib/reportError';
import { usePremiumStore } from '@/stores/premium';
import { customerInfo, fakeStore, storeError } from '@/test-utils/purchases';

import { purchasesKey, purchasesReady, startPurchases } from '../purchases';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

const keys = { android: 'goog_a', ios: 'appl_i', test: 'test_t' };
let stop = () => {};
beforeEach(() => {
  usePremiumStore.setState({ unlocked: false });
  jest.mocked(reportError).mockClear();
});
afterEach(() => stop());

describe('purchasesKey', () => {
  test('the development app uses the Test Store key when there is one', () => {
    expect(
      purchasesKey({ platform: 'android', variant: 'development', dev: true, channel: null, keys }),
    ).toBe('test_t');
    expect(
      purchasesKey({
        platform: 'ios',
        variant: 'development',
        dev: false,
        channel: 'development',
        keys,
      }),
    ).toBe('test_t');
    expect(
      purchasesKey({
        platform: 'android',
        variant: 'development',
        dev: true,
        channel: null,
        keys: { ...keys, test: '' },
      }),
    ).toBe('goog_a');
  });

  test('preview and store builds never get the test key (RevenueCat would crash them)', () => {
    expect(
      purchasesKey({
        platform: 'android',
        variant: 'preview',
        dev: false,
        channel: 'preview',
        keys,
      }),
    ).toBe('goog_a');
    expect(
      purchasesKey({
        platform: 'android',
        variant: 'production',
        dev: false,
        channel: 'production',
        keys,
      }),
    ).toBe('goog_a');
    expect(
      purchasesKey({
        platform: 'ios',
        variant: 'production',
        dev: false,
        channel: 'production',
        keys,
      }),
    ).toBe('appl_i');
    const onlyTest = { android: '', ios: '', test: 'test_t' };
    expect(
      purchasesKey({
        platform: 'android',
        variant: 'preview',
        dev: false,
        channel: 'preview',
        keys: onlyTest,
      }),
    ).toBe('');
    expect(
      purchasesKey({ platform: 'web', variant: 'production', dev: false, channel: null, keys }),
    ).toBe('');
  });
});

test('an update published without APP_VARIANT ("development") to a store app: never the test key', () => {
  expect(
    purchasesKey({
      platform: 'android',
      variant: 'development',
      dev: false,
      channel: 'production',
      keys,
    }),
  ).toBe('goog_a');
  expect(
    purchasesKey({ platform: 'android', variant: 'development', dev: false, channel: null, keys }),
  ).toBe('goog_a');
});

describe('startPurchases', () => {
  test('no key yet: RevenueCat is not started', () => {
    const store = fakeStore();
    stop = startPurchases({ client: store.client, key: '' });
    expect(store.client.configure).not.toHaveBeenCalled();
    expect(purchasesReady()).toBe(false);
  });

  test('a bought Premium opens; a later answer without it (a refund) locks again', async () => {
    const store = fakeStore(Promise.resolve(customerInfo(true)));
    stop = startPurchases({ client: store.client, key: 'goog_a' });
    expect(store.client.configure).toHaveBeenCalledWith({ apiKey: 'goog_a' });
    expect(purchasesReady()).toBe(true);
    await Promise.resolve();
    expect(usePremiumStore.getState().unlocked).toBe(true);
    store.push(customerInfo(false));
    expect(usePremiumStore.getState().unlocked).toBe(false);
  });

  test('offline at start: the remembered Premium stays, and nothing is reported', async () => {
    usePremiumStore.setState({ unlocked: true });
    const store = fakeStore(Promise.reject(storeError('35')));
    stop = startPurchases({ client: store.client, key: 'goog_a' });
    await new Promise(process.nextTick);
    expect(usePremiumStore.getState().unlocked).toBe(true);
    expect(reportError).not.toHaveBeenCalled();
  });

  test('another failure at start keeps the remembered state and is reported', async () => {
    usePremiumStore.setState({ unlocked: true });
    const broken = storeError('23');
    const store = fakeStore(Promise.reject(broken));
    stop = startPurchases({ client: store.client, key: 'goog_a' });
    await new Promise(process.nextTick);
    expect(usePremiumStore.getState().unlocked).toBe(true);
    expect(reportError).toHaveBeenCalledWith(broken, 'premium.start');
  });

  test('a late start-up answer from before a purchase does not lock it again', async () => {
    let answer = (_: CustomerInfo) => {};
    const store = fakeStore(new Promise((resolve) => (answer = resolve)));
    stop = startPurchases({ client: store.client, key: 'goog_a' });
    store.push(customerInfo(true));
    answer(customerInfo(false));
    await new Promise(process.nextTick);
    expect(usePremiumStore.getState().unlocked).toBe(true);
  });

  test('stopping removes the listener', () => {
    const store = fakeStore();
    stop = startPurchases({ client: store.client, key: 'goog_a' });
    stop();
    stop = () => {};
    expect(store.client.removeCustomerInfoUpdateListener).toHaveBeenCalled();
    expect(purchasesReady()).toBe(false);
  });
});
