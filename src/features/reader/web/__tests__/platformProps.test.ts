import { pagePlatformProps } from '../platformProps';

const FOLDER = 'file:///cache/reader/v1/';

describe('pagePlatformProps', () => {
  test('Android: file access for the page and its fonts, and no iPhone-only settings', () => {
    const props = pagePlatformProps('android', FOLDER);
    expect(props).toEqual({
      allowFileAccess: true,
      allowFileAccessFromFileURLs: true,
      setSupportMultipleWindows: false,
    });
    // React Native 0.88 aborts the app on Android when it gets dataDetectorTypes as a string.
    expect(props).not.toHaveProperty('dataDetectorTypes');
  });

  test('iOS: reads only the page folder; no phone-number links or link previews', () => {
    expect(pagePlatformProps('ios', FOLDER)).toEqual({
      allowingReadAccessToURL: FOLDER,
      dataDetectorTypes: 'none',
      allowsLinkPreview: false,
    });
  });
});
