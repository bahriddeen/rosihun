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
        // Android loads a page's @font-face files through this; the page's security policy
        // (reader-web/index.html) keeps its script from reading any file.
        allowFileAccessFromFileURLs: true,
        setSupportMultipleWindows: false,
      };
}
