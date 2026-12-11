import { storage } from '@/lib/storage/mmkv';

import { usePremiumStore } from '../premium';

beforeEach(() => {
  storage.remove('premium-entitlement');
  usePremiumStore.setState({ unlocked: false });
});

test('the entitlement is saved on the phone and read back after a restart', async () => {
  usePremiumStore.getState().setUnlocked(true);
  expect(JSON.parse(storage.getString('premium-entitlement') ?? '{}')).toMatchObject({
    state: { unlocked: true },
  });
  // A restart: memory starts locked (which zustand saves too), then reads what the phone kept.
  const kept = storage.getString('premium-entitlement') ?? '';
  usePremiumStore.setState({ unlocked: false });
  storage.set('premium-entitlement', kept);
  await usePremiumStore.persist.rehydrate();
  expect(usePremiumStore.getState().unlocked).toBe(true);
});

test.each([['"yes"'], ['1'], ['null'], ['{"a":true}']])(
  'a damaged saved value (%s) means locked',
  async (value) => {
    usePremiumStore.setState({ unlocked: true });
    storage.set('premium-entitlement', `{"state":{"unlocked":${value}},"version":1}`);
    await usePremiumStore.persist.rehydrate();
    expect(usePremiumStore.getState().unlocked).toBe(false);
  },
);
