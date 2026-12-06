import type { ReadingDefaults } from '@/stores/settings';
import { READER_SIZES, READER_SPACING, READER_THEMES, readerThemeFor } from '@/theme/reader';
import { colorsFor } from '@/theme/tokens';

import type { ReaderLook } from './bridge';

/**
 * The look the reader page draws with: one book's reading settings resolved to colours and sizes.
 * Side margins follow the design: 24 pt on phones, 40 on tablets, 56 on wide tablets.
 */
export function readerLook(
  reading: ReadingDefaults,
  appScheme: 'light' | 'dark',
  layout: { kind: 'phone' | 'tablet'; wide: boolean },
): ReaderLook {
  const theme = readerThemeFor(reading.theme, appScheme);
  return {
    theme,
    colors: READER_THEMES[theme],
    accent: colorsFor(theme === 'dark' ? 'dark' : 'light').accentInk,
    arabicFont: reading.arabicFont,
    latinFont: reading.latinFont,
    fontSize: READER_SIZES.arabic[reading.size] ?? READER_SIZES.arabic[1],
    lineHeight: READER_SPACING.arabic[reading.spacing] ?? READER_SPACING.arabic[1],
    harakat: reading.harakat,
    side: layout.kind === 'tablet' ? (layout.wide ? 56 : 40) : 24,
  };
}
