/**
 * Whether the phone itself shows a notice when an app copies text. Android 13 (API 33) and later
 * show a preview of the copied text; Android's guidance is that apps then show nothing of their own,
 * so the reader's "Copied" note is only for older Android and iOS.
 */
export function systemShowsCopyNotice(os: string, version: string | number): boolean {
  return os === 'android' && Number(version) >= 33;
}
