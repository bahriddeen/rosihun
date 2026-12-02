import { screen } from '@testing-library/react-native';

import { isProductionBuild } from '@/lib/sentry';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';

import { StatesPreviewScreen } from '../StatesPreviewScreen';

jest.mock('@/lib/sentry', () => ({
  ...jest.requireActual<object>('@/lib/sentry'),
  isProductionBuild: jest.fn(() => false),
}));

const open = () =>
  renderRoutes(
    { index: () => null, 'dev/states': StatesPreviewScreen },
    { initialUrl: '/dev/states' },
  );

describe('StatesPreviewScreen', () => {
  test('every screen state, the content error and the row tags', async () => {
    jest.mocked(isProductionBuild).mockReturnValue(false);
    await open();
    expect(screen.getByLabelText('Yuklanmoqda…')).toBeTruthy();
    for (const title of [
      'Hozirça bu yerda heç narsa yöq',
      'Nimadir notöğri ketdi',
      'Internet yöq',
      'Premium bilan oçiladi',
      'Tez orada',
    ])
      expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    expect(screen.getByText('Kitoblar bazasi oçilmaganda')).toBeTruthy();
    expect(screen.getByText('Premium bilan oçiladigan qator')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('the production app never shows it', async () => {
    jest.mocked(isProductionBuild).mockReturnValue(true);
    await open();
    expect(screen).toHavePathname('/');
  });
});
