import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';
import { usePremiumStore } from '@/stores/premium';

/**
 * Whether Premium is unlocked: bought (the store's answer, remembered offline). Development and
 * preview builds can also flip the Premium preview switch to test both sides (`isProductionBuild`
 * fails closed, so an unknown build never honours it).
 */
export function usePremium(): boolean {
  const bought = usePremiumStore((state) => state.unlocked);
  const devEnabled = useDevPremium((state) => state.enabled);
  return bought || (!isProductionBuild() && devEnabled);
}
