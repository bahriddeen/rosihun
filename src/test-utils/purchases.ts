import type { CustomerInfo } from 'react-native-purchases';

import type { PurchasesClient } from '@/features/premium/purchases';

/** What RevenueCat says the customer owns. */
export const customerInfo = (premium: boolean): CustomerInfo =>
  ({
    entitlements: { active: premium ? { premium: { identifier: 'premium' } } : {}, all: {} },
  }) as unknown as CustomerInfo;

/** RevenueCat's error for a code (PURCHASES_ERROR_CODE). */
export const storeError = (code: string) => Object.assign(new Error(`store ${code}`), { code });

/** A RevenueCat stand-in: records calls and lets a test push customer-info updates. */
export function fakeStore(first: Promise<CustomerInfo> = Promise.resolve(customerInfo(false))) {
  const listeners: ((info: CustomerInfo) => void)[] = [];
  const client = {
    configure: jest.fn(),
    getCustomerInfo: jest.fn(() => first),
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
    addCustomerInfoUpdateListener: jest.fn((listener: (info: CustomerInfo) => void) => {
      listeners.push(listener);
    }),
    removeCustomerInfoUpdateListener: jest.fn(() => true),
  };
  const push = (info: CustomerInfo) => listeners.forEach((listener) => listener(info));
  return { client: client as unknown as PurchasesClient & typeof client, push };
}
