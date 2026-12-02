import { I18nManager } from 'react-native';

import { arabicTextAlign, isolate, stripHarakat } from '../bidi';

describe('isolate', () => {
  test('wraps a run in first-strong isolate marks', () => {
    expect(isolate('Nahv')).toBe('⁨Nahv⁩');
  });
});

describe('stripHarakat', () => {
  test('removes the vowel marks', () => {
    expect(stripHarakat('مَسْحِ')).toBe('مسح');
  });

  test('removes the dagger alif and tanwin, keeps letters', () => {
    expect(stripHarakat('هٰذَا كِتَابٌ')).toBe('هذا كتاب');
  });
});

describe('arabicTextAlign', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('aligns Arabic to the right edge in a left-to-right UI', () => {
    jest.replaceProperty(I18nManager, 'isRTL', false);
    expect(arabicTextAlign()).toBe('right');
  });

  test("uses 'left' in a right-to-left UI, which React Native flips to the right edge", () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    expect(arabicTextAlign()).toBe('left');
  });
});
