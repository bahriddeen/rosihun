import { fireEvent, type screen as Screen } from '@testing-library/react-native';

import type { AppToPage } from '@/features/reader/bridge';

/** Acts as the page inside the (mocked) web view: delivers `message` to the app's `onMessage`. */
export async function sendFromPage(
  screen: typeof Screen,
  message: unknown,
  testID = 'webview',
): Promise<void> {
  await fireEvent(screen.getByTestId(testID), 'message', {
    nativeEvent: { data: JSON.stringify(message) },
  });
}

/** What the app sent to the (mocked) web view, decoded from the scripts it injected (`toPageScript`). */
export function injectedMessages(screen: typeof Screen, testID = 'webview'): AppToPage[] {
  const inject = screen.getByTestId(testID).props.injectJavaScript as jest.Mock<void, [string]>;
  return inject.mock.calls.map(([script]) => {
    const json = /receive\(([\s\S]*)\);true;$/.exec(script)?.[1];
    if (json === undefined) throw new Error(`Not a page message: ${script.slice(0, 80)}`);
    return JSON.parse(json) as AppToPage;
  });
}
