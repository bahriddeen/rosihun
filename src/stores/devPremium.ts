import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { reportError } from '@/lib/reportError';
import { zustandStorage } from '@/lib/storage/mmkv';

type DevPremiumState = { enabled: boolean; setEnabled: (enabled: boolean) => void };

/**
 * Development and preview builds only: a switch (Profile → developer section) that pretends Premium is
 * unlocked, to test locked screens both ways before the real purchase arrives (Phase 6).
 * Production builds ignore it (usePremium).
 */
export const useDevPremium = create<DevPremiumState>()(
  persist((set) => ({ enabled: false, setEnabled: (enabled) => set({ enabled }) }), {
    name: 'dev-premium',
    version: 1,
    storage: createJSONStorage(() => zustandStorage),
    partialize: ({ enabled }) => ({ enabled }),
    merge: (persisted, current) => ({
      ...current,
      enabled:
        typeof persisted === 'object' &&
        persisted !== null &&
        (persisted as { enabled?: unknown }).enabled === true,
    }),
    onRehydrateStorage: () => (_state, error) => {
      if (error) reportError(error, 'devPremium.hydrate');
    },
  }),
);
