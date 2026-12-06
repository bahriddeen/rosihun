import type { WebViewProps } from 'react-native-webview';

type SuppressMenuItem = NonNullable<WebViewProps['suppressMenuItems']>[number];

/** Every item iOS may add to the text-selection menu (react-native-webview 14 `SuppressMenuItem`). */
const ALL_IOS_ITEMS: SuppressMenuItem[] = [
  'cut',
  'copy',
  'paste',
  'replace',
  'bold',
  'italic',
  'underline',
  'select',
  'selectAll',
  'translate',
  'lookup',
  'share',
];

/**
 * Turns the phone's own selection menu off, so the reader can draw the design's toolbar instead
 * (PLAN.md §7 risk 2). An empty `menuItems` replaces Android's Copy / Select all bar with an empty one
 * and, on iOS, refuses every system action; iOS also gets the explicit list (and loses Look Up).
 */
export function selectionMenuProps(
  os: 'ios' | 'android',
): Pick<WebViewProps, 'menuItems' | 'suppressMenuItems'> {
  return os === 'ios'
    ? { menuItems: [], suppressMenuItems: [...ALL_IOS_ITEMS] }
    : { menuItems: [] };
}
