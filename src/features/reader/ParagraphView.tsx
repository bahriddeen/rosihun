import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import type { ArabicFont } from '@/theme/fonts';
import type { ReaderColors } from '@/theme/reader';

import type { DisplayBlock } from './paragraphs';

export type ParagraphStyle = {
  font: ArabicFont;
  /** Arabic px size (a step of READER_SIZES.arabic). */
  size: number;
  /** Line height factor (a step of READER_SPACING.arabic). */
  leading: number;
  harakat: boolean;
  colors: ReaderColors;
};

const HEADING_SCALE = { h1: 1.3, h2: 1.15, h3: 1.05 } as const;

/** One heading, paragraph or the footnotes of a chapter, in the book's reading settings. */
export const ParagraphView = memo(function ParagraphView({
  block,
  look,
}: {
  block: DisplayBlock;
  look: ParagraphStyle;
}) {
  const { t } = useTranslation();
  const { font, size, leading, harakat, colors } = look;
  if (block.kind === 'notes') {
    return (
      <View style={{ marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderColor: colors.line }}>
        <AppText weight="semibold" size={13} style={{ color: colors.ink2, marginBottom: 6 }}>
          {t('reader.footnotes')}
        </AppText>
        <ArabicText
          font={font}
          size={Math.round(size * 0.8)}
          leading={leading}
          harakat={harakat}
          style={{ color: colors.ink2 }}
        >
          {block.text}
        </ArabicText>
      </View>
    );
  }
  if (block.kind === 'p') {
    return (
      <ArabicText
        font={font}
        size={size}
        leading={leading}
        harakat={harakat}
        style={{ color: colors.ink, marginBottom: 12 }}
      >
        {block.text}
      </ArabicText>
    );
  }
  return (
    <ArabicText
      accessibilityRole="header"
      font={font}
      weight="bold"
      size={Math.round(size * HEADING_SCALE[block.kind])}
      leading={Math.min(leading, 1.8)}
      harakat={harakat}
      style={{
        color: block.kind === 'h3' ? colors.ink : colors.arInk,
        marginTop: 4,
        marginBottom: 10,
      }}
    >
      {block.text}
    </ArabicText>
  );
});
