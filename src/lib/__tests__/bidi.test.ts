import { I18nManager } from 'react-native';

import {
  arabicTextAlign,
  isolate,
  paragraphDirectionMark,
  startsRightToLeft,
  stripHarakat,
  textAlignFor,
} from '../bidi';

describe('isolate', () => {
  test('wraps a run in first-strong isolate marks', () => {
    expect(isolate('Nahv')).toBe('\u2068Nahv\u2069');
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

describe('textAlignFor (text typed by the user, aligned by its first letter)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('a note starting with Arabic sits on the right edge, a Latin one on the left', () => {
    jest.replaceProperty(I18nManager, 'isRTL', false);
    expect(startsRightToLeft('  «اسْمٌ» (ism)')).toBe(true);
    expect(textAlignFor('«اسْمٌ» (ism)')).toBe('right');
    expect(startsRightToLeft('Ism (اسْمٌ)')).toBe(false);
    expect(textAlignFor('Ism (اسْمٌ)')).toBe('left');
  });

  test('in a right-to-left UI the sides are written the other way round (React Native flips them)', () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    expect(textAlignFor('اسْمٌ')).toBe('left');
    expect(textAlignFor('Ism')).toBe('right');
  });

  test('no letters yet: the start of the UI', () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    expect(startsRightToLeft('12 ')).toBe(false);
    expect(textAlignFor('')).toBe('left');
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
