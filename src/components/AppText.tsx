import { useTranslation } from 'react-i18next';
import { Text, type TextProps } from 'react-native';

import { DEFAULT_LANGUAGE, isLanguage } from '@/lib/i18n/languages';
import { uiFontFamily, type FontWeight } from '@/theme/fonts';

export type AppTextProps = TextProps & {
  /** Use this instead of `font-bold` / `font-semibold` classes: custom fonts pick weight by family. */
  weight?: FontWeight;
};

/** All UI text goes through AppText, so it gets the design's font for the current UI language. */
export function AppText({ weight = 'regular', style, ...props }: AppTextProps) {
  const { i18n } = useTranslation();
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;
  return <Text {...props} style={[{ fontFamily: uiFontFamily(language, weight) }, style]} />;
}
