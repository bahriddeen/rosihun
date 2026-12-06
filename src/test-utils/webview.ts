import { fireEvent, type screen as Screen } from '@testing-library/react-native';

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
