import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { reportError } from '@/lib/reportError';
import { zustandStorage } from '@/lib/storage/mmkv';

type PremiumState = { unlocked: boolean; setUnlocked: (unlocked: boolean) => void };

/**
 * Whether the store says Premium was bought (RevenueCat's `premium` entitlement), as last heard. Kept
 * on the phone so Premium stays open offline and after a restart; only a fresh answer from the store
 * changes it (a refund locks it again).
 */
export const usePremiumStore = create<PremiumState>()(
  persist((set) => ({ unlocked: false, setUnlocked: (unlocked) => set({ unlocked }) }), {
    name: 'premium-entitlement',
    version: 1,
    storage: createJSONStorage(() => zustandStorage),
    partialize: ({ unlocked }) => ({ unlocked }),
    // Anything but a saved `true` (another app version, damage) means locked.
    merge: (persisted, current) => ({
      ...current,
      unlocked:
        typeof persisted === 'object' &&
        persisted !== null &&
        (persisted as { unlocked?: unknown }).unlocked === true,
    }),
    onRehydrateStorage: () => (_state, error) => {
      if (error) reportError(error, 'premium.hydrate');
    },
  }),
);
