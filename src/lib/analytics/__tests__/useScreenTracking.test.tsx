import { fireEvent, screen } from '@testing-library/react-native';
import { router, Slot } from 'expo-router';
import { Text } from 'react-native';

import { renderRoutes } from '@/test-utils/router';

import * as analytics from '../analytics';
import { useScreenTracking } from '../useScreenTracking';

function Layout() {
  useScreenTracking();
  return <Slot />;
}

test('each screen is sent once by its route pattern: groups dropped, IDs never', async () => {
  const trackScreen = jest.spyOn(analytics, 'trackScreen').mockImplementation(() => {});
  await renderRoutes(
    {
      _layout: Layout,
      '(tabs)/library': () => <Text onPress={() => router.push('/reader/quduri/c12')}>open</Text>,
      'reader/[bookId]/[chapterId]': () => null,
    },
    { initialUrl: '/library' },
  );
  await fireEvent.press(screen.getByText('open'));
  expect(trackScreen.mock.calls).toEqual([['/library'], ['/reader/[bookId]/[chapterId]']]);
});
