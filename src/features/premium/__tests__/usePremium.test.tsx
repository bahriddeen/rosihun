import { renderHook } from '@testing-library/react-native';

import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';
import { usePremiumStore } from '@/stores/premium';

import { usePremium } from '../usePremium';

jest.mock('@/lib/sentry', () => ({
  ...jest.requireActual<object>('@/lib/sentry'),
  isProductionBuild: jest.fn(() => true),
}));

const premium = async () => (await renderHook(() => usePremium())).result.current;

beforeEach(() => {
  usePremiumStore.setState({ unlocked: false });
  useDevPremium.setState({ enabled: false });
});

test('store app: the bought entitlement opens Premium; the test switch does not', async () => {
  jest.mocked(isProductionBuild).mockReturnValue(true);
  useDevPremium.setState({ enabled: true });
  expect(await premium()).toBe(false);
  usePremiumStore.setState({ unlocked: true });
  expect(await premium()).toBe(true);
});

test('test builds: the bought entitlement or the Premium preview switch', async () => {
  jest.mocked(isProductionBuild).mockReturnValue(false);
  expect(await premium()).toBe(false);
  useDevPremium.setState({ enabled: true });
  expect(await premium()).toBe(true);
  useDevPremium.setState({ enabled: false });
  usePremiumStore.setState({ unlocked: true });
  expect(await premium()).toBe(true);
});
