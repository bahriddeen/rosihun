// Test helper (not bundled): the reading settings the page tests start from.
import type { ReaderLook } from '../src/features/reader/bridge';
import { READER_THEMES } from '../src/theme/reader';

export const LOOK: ReaderLook = {
  theme: 'light',
  colors: READER_THEMES.light,
  accent: '#7A5C1F',
  arabicFont: 'uthman',
  latinFont: 'notoSerif',
  fontSize: 22,
  lineHeight: 1.9,
  harakat: true,
  side: 24,
};
