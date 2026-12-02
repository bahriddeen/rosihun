import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';

/**
 * Whether Premium is unlocked. Until the purchase arrives (Phase 6) this is always false in the
 * production app; development and preview builds can flip a switch to test both sides
 * (`isProductionBuild` fails closed, so an unknown build never shows the switch).
 */
export function usePremium(): boolean {
  const devEnabled = useDevPremium((state) => state.enabled);
  return isProductionBuild() ? false : devEnabled;
}
