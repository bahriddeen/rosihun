import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
} from 'react-native-purchases';

import { track } from '@/lib/analytics/analytics';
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

/** A store action runs once at a time: a second tap while it runs gets the same answer. */
function oneAtATime<A extends unknown[], T>(
  run: (...args: A) => Promise<T>,
): (...args: A) => Promise<T> {
  let running: Promise<T> | null = null;
  return (...args) => {
    running ??= run(...args).finally(() => {
      running = null;
    });
    return running;
  };
}

/** What the paywall can offer: the price from the store, or why there is none. */
export type Offer =
  | { kind: 'ready'; price: string; pkg: PurchasesPackage }
  | { kind: 'notSetUp' }
  | { kind: 'unavailable'; offline: boolean };

/** The lifetime package of the current offering (or the one selling premium_lifetime), with its price. */
export async function loadOffer(store: PurchasesClient | null = client): Promise<Offer> {
  if (!store) return { kind: 'notSetUp' };
  try {
    const current = (await store.getOfferings()).current;
    const pkg =
      current?.lifetime ??
      current?.availablePackages.find((p) => p.product.identifier === PRODUCT_ID);
    if (pkg) return { kind: 'ready', price: pkg.product.priceString, pkg };
    reportError(
      new Error('No Premium package in the current RevenueCat offering'),
      'premium.offer',
    );
    return { kind: 'unavailable', offline: false };
  } catch (error) {
    const offline = isOffline(error);
    if (!offline) reportError(error, 'premium.offer');
    return { kind: 'unavailable', offline };
  }
}

export type PurchaseOutcome =
  'bought' | 'cancelled' | 'pending' | 'offline' | 'notAllowed' | 'failed';
export type RestoreOutcome = 'restored' | 'nothing' | 'offline' | 'failed' | 'notSetUp';

async function restore(store: PurchasesClient | null): Promise<RestoreOutcome> {
  if (!store) return 'notSetUp';
  try {
    const found = applyCustomerInfo(await store.restorePurchases());
    track('premium_restore', { found });
    return found ? 'restored' : 'nothing';
  } catch (error) {
    if (isOffline(error)) return 'offline';
    reportError(error, 'premium.restore');
    return 'failed';
  }
}

/** Finds Premium bought earlier on this store account (a new phone, a reinstall). */
export const restorePremium = oneAtATime(
  (store: PurchasesClient | null = client): Promise<RestoreOutcome> => restore(store),
);

async function buy(pkg: PurchasesPackage, store: PurchasesClient | null): Promise<PurchaseOutcome> {
  const outcome = await purchase(pkg, store);
  if (outcome === 'bought' || outcome === 'pending' || outcome === 'failed') {
    track('premium_purchase', { result: outcome });
  }
  return outcome;
}

async function purchase(
  pkg: PurchasesPackage,
  store: PurchasesClient | null,
): Promise<PurchaseOutcome> {
  if (!store) return 'failed';
  try {
    const { customerInfo } = await store.purchasePackage(pkg);
    if (applyCustomerInfo(customerInfo)) return 'bought';
    reportError(new Error('Paid, but RevenueCat gave no premium entitlement'), 'premium.buy');
    return 'failed';
  } catch (error) {
    switch (storeErrorCode(error)) {
      case PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR:
        return 'cancelled';
      // Paid in a shop, waiting for a parent…: the entitlement arrives later through the listener.
      case PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR:
        return 'pending';
      case PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR:
        return 'notAllowed';
      case PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR:
        return (await restore(store)) === 'restored' ? 'bought' : 'failed';
    }
    if (isOffline(error)) return 'offline';
    reportError(error, 'premium.buy');
    return 'failed';
  }
}

/** Buys Premium through the store's own payment sheet. */
export const buyPremium = oneAtATime(
  (pkg: PurchasesPackage, store: PurchasesClient | null = client): Promise<PurchaseOutcome> =>
    buy(pkg, store),
);
