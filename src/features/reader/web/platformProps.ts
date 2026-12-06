import type { WebViewProps } from 'react-native-webview';

/**
 * The reader page's web view settings that exist on one platform only. Each platform gets only its
 * own: React Native 0.88 aborts the app on Android when an iPhone-only setting such as
 * `dataDetectorTypes` arrives as a string.
 */
export function pagePlatformProps(os: 'ios' | 'android', folder: string): WebViewProps {
  return os === 'ios'
    ? { allowingReadAccessToURL: folder, dataDetectorTypes: 'none', allowsLinkPreview: false }
    : {
        allowFileAccess: true,
        allowFileAccessFromFileURLs: true,
        setSupportMultipleWindows: false,
      };
}
