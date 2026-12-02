import { useTranslation } from 'react-i18next';
import { Text, type TextProps } from 'react-native';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@/lib/i18n/languages';
import { textSize, uiFontFamily, type FontWeight } from '@/theme/fonts';

export type AppTextProps = TextProps & {
  /** Use this instead of `font-bold` / `font-semibold` classes: custom fonts pick weight by family. */
  weight?: FontWeight;
  /** The design's (Latin) px size; Arabic gets its larger step automatically. Use instead of `text-[..]`. */
  size?: number;
  /** Line height as a multiple of the font size, when the design sets one (e.g. 1.2 for titles). */
  leading?: number;
};

/** The current UI language (falls back to Uzbek before i18n is ready). */
export function useUiLanguage(): Language {
  const { i18n } = useTranslation();
  return isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;
}

/** All UI text goes through AppText, so it gets the design's font and size for the current UI language. */
export function AppText({ weight = 'regular', size, leading, style, ...props }: AppTextProps) {
  const language = useUiLanguage();
  const sizing = size === undefined ? null : textSize(language, size);
  const lineHeight =
    sizing && leading !== undefined ? Math.round(sizing.fontSize * leading) : sizing?.lineHeight;
  return (
    <Text
      {...props}
      style={[
        { fontFamily: uiFontFamily(language, weight) },
        sizing ? { fontSize: sizing.fontSize, lineHeight } : null,
        style,
      ]}
    />
  );
}
