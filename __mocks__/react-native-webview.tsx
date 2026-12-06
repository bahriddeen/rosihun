// Jest stand-in for react-native-webview, which needs the native app. It renders a plain View that
// keeps every prop (so tests can read `menuItems`, call `onMessage`…) and records what the app
// sends to the page: the View's `injectJavaScript` prop is the same jest.fn() as the ref's.
// Helpers: src/test-utils/webview.ts.
import { forwardRef, useImperativeHandle, useMemo } from 'react';
import { View, type ViewProps } from 'react-native';

type Handle = {
  injectJavaScript: jest.Mock<void, [string]>;
  reload: jest.Mock<void, []>;
  postMessage: jest.Mock<void, [string]>;
};

export const WebView = forwardRef<Handle, ViewProps & { [prop: string]: unknown }>(
  function WebView(props, ref) {
    const handle = useMemo<Handle>(
      () => ({ injectJavaScript: jest.fn(), reload: jest.fn(), postMessage: jest.fn() }),
      [],
    );
    useImperativeHandle(ref, () => handle, [handle]);
    const testID = typeof props.testID === 'string' ? props.testID : 'webview';
    return <View {...props} {...{ injectJavaScript: handle.injectJavaScript }} testID={testID} />;
  },
);

export default WebView;
