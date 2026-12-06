import { WebView } from 'react-native-webview';

/**
 * react-native-webview 14 types its component as `WebView<P = undefined>` with props
 * `WebViewProps & P`; TypeScript 6 reduces `WebViewProps & undefined` to `never`, so no prop
 * type-checks. Fixing P to `object` keeps the props. At run time this is the same component.
 */
export const TypedWebView = WebView<object>;
export type TypedWebViewRef = WebView<object>;
