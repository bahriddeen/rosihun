import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { arabicTextAlign, stripHarakat } from '@/lib/bidi';
import { arabicFontFamily, type ArabicFont, type ReadingWeight } from '@/theme/fonts';

export type ArabicTextProps = Omit<TextProps, 'children'> & {
  /** The text; nested `<Text>` parts (a highlighted quote) keep their own marks: `harakat` strips strings only. */
  children: ReactNode;
  font: ArabicFont;
  /** The Arabic px size itself (e.g. a step of READER_SIZES.arabic), not a Latin design size. */
  size: number;
  weight?: ReadingWeight;
  /** Line height as a multiple of the size; defaults to 1.9 for the reading fonts, 1.55 for Plex. */
  leading?: number;
  /** false hides the vowel marks (the reader's "harakat" switch). */
  harakat?: boolean;
};

/**
 * Arabic original text (book text, titles, answers): always right-to-left and on the right edge,
 * in either UI direction, in one of the reading fonts.
 */
export function ArabicText({
  children,
  font,
  size,
  weight = 'regular',
  leading,
  harakat = true,
  style,
  ...props
}: ArabicTextProps) {
  const factor = leading ?? (font === 'plex' ? 1.55 : 1.9);
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: arabicFontFamily(font, weight),
          fontSize: size,
          lineHeight: Math.round(size * factor),
          writingDirection: 'rtl',
          textAlign: arabicTextAlign(),
        },
        style,
      ]}
    >
      {harakat || typeof children !== 'string' ? children : stripHarakat(children)}
    </Text>
  );
}
