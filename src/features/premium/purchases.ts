import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, PURCHASES_ERROR_CODE } from 'react-native-purchases';

import { reportError } from '@/lib/reportError';
import { appVariant } from '@/lib/sentry';
import { usePremiumStore } from '@/stores/premium';

/** RevenueCat's entitlement for Premium, and the one-time store product that grants it (PLAN §8 Q1). */
export const ENTITLEMENT = 'premium';
export const PRODUCT_ID = 'premium_lifetime';

/** The part of RevenueCat the app uses (tests pass a stand-in). */
export type PurchasesClient = Pick<
  typeof Purchases,
  | 'configure'
  | 'getCustomerInfo'
  | 'getOfferings'
  | 'purchasePackage'
  | 'restorePurchases'
  | 'addCustomerInfoUpdateListener'
  | 'removeCustomerInfoUpdateListener'
>;

export type PurchasesKeys = { android?: string; ios?: string; test?: string };

/**
 * The RevenueCat key for this build. The development app uses the Test Store key when there is one
 * (purchases simulated by RevenueCat, no store account needed); every other build uses its store's
 * key, never the test one: RevenueCat stops a release build on purpose if it gets a test key.
 */
export function purchasesKey({
  platform,
  variant,
  keys,
}: {
  platform: string;
  variant: string;
  keys: PurchasesKeys;
}): string {
  if (variant === 'development' && keys.test) return keys.test;
  if (platform === 'android') return keys.android ?? '';
  if (platform === 'ios') return keys.ios ?? '';
  return '';
}

function configuredKeys(): PurchasesKeys {
  const value: unknown = Constants.expoConfig?.extra?.revenueCat;
  if (typeof value !== 'object' || value === null) return {};
  const pick = (name: keyof PurchasesKeys) => {
    const key: unknown = (value as Record<string, unknown>)[name];
    return typeof key === 'string' ? key : '';
  };
  return { android: pick('android'), ios: pick('ios'), test: pick('test') };
}

const defaultKey = () =>
  purchasesKey({ platform: Platform.OS, variant: appVariant(), keys: configuredKeys() });

/** RevenueCat's error code (PURCHASES_ERROR_CODE), or null for any other error. */
export function storeErrorCode(error: unknown): string | null {
  const code: unknown =
    typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === 'string' ? code : null;
}

export const isOffline = (error: unknown): boolean => {
  const code = storeErrorCode(error);
  return (
    code === PURCHASES_ERROR_CODE.NETWORK_ERROR ||
    code === PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR
  );
};

/** Remembers what the store says: Premium open or not (a refund closes it). */
export function applyCustomerInfo(info: CustomerInfo): boolean {
  const unlocked = ENTITLEMENT in info.entitlements.active;
  usePremiumStore.getState().setUnlocked(unlocked);
  return unlocked;
}

let client: PurchasesClient | null = null;

/** The started RevenueCat, or null when this build has no key (purchases not set up yet). */
export const activeClient = (): PurchasesClient | null => client;
export const purchasesReady = (): boolean => client !== null;

/**
 * Starts RevenueCat if this build has a key, then follows every answer about the customer: at start
 * and whenever it changes (a pending payment that completes, a refund). Offline, the remembered
 * state stays. Returns a stop.
 */
export function startPurchases({
  client: store = Purchases,
  key = defaultKey(),
}: { client?: PurchasesClient; key?: string } = {}): () => void {
  if (!key) return () => {};
  try {
    store.configure({ apiKey: key });
  } catch (error) {
    reportError(error, 'premium.configure');
    return () => {};
  }
  client = store;
  const listener = (info: CustomerInfo) => {
    applyCustomerInfo(info);
  };
  store.addCustomerInfoUpdateListener(listener);
  store
    .getCustomerInfo()
    .then(applyCustomerInfo)
    .catch((error: unknown) => {
      if (!isOffline(error)) reportError(error, 'premium.start');
    });
  return () => {
    store.removeCustomerInfoUpdateListener(listener);
    client = null;
  };
}
