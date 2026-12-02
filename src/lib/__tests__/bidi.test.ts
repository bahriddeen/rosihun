import { I18nManager } from 'react-native';

import { arabicTextAlign, isolate, paragraphDirectionMark, stripHarakat } from '../bidi';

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

describe('paragraphDirectionMark', () => {
  const LRM = '\u200E';
  const RLM = '\u200F';

  test('Uzbek line starting with an Arabic word: a left-to-right mark, so it does not read backwards', () => {
    expect(paragraphDirectionMark('الفقير (faqir) kim?', false)).toBe(LRM);
  });

  test('Arabic line starting with a Latin word: a right-to-left mark', () => {
    expect(paragraphDirectionMark('Nisob ما هو؟', true)).toBe(RLM);
  });

  test('no mark when the first letter already sets the UI direction (digits and emoji are skipped)', () => {
    expect(paragraphDirectionMark('Faqir kim?', false)).toBe('');
    expect(paragraphDirectionMark('🤲 5 الفقير', true)).toBe('');
    expect(paragraphDirectionMark('🤲 5 ta', false)).toBe('');
    expect(paragraphDirectionMark('123', true)).toBe('');
  });
});
