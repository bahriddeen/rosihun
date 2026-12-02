import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { BookId } from '@/content/schema/book';
import { isRTL } from '@/lib/i18n/languages';
import { BOOK_STYLES } from '@/features/library/bookStyles';
import { COVER_COLORS, OVERLAY_COLORS } from '@/theme/tokens';

import { AppText, useUiLanguage } from './AppText';
import { ArabicText } from './ArabicText';

const CRESCENT = 'M64.88 1.59A10.61 10.61 0 1 0 76.64 17.99A10.86 10.86 0 0 1 64.88 1.59Z';

export type CoverProps = {
  bookId: BookId;
  width: number;
  /** Dims the cover (a Premium book that is not unlocked). */
  locked?: boolean;
  testID?: string;
};

/**
 * The generated book cover (Cover.dc.html): book colour, darker spine, two gold frames, a crescent, the
 * Arabic short title in Amiri, and the Latin name under it on Uzbek and Turkish screens when there is room.
 * All measures are fractions of the width, as in the design.
 */
export function Cover({ bookId, width, locked = false, testID }: CoverProps) {
  const language = useUiLanguage();
  const style = BOOK_STYLES[bookId];
  const height = Math.round(width * 1.4);
  const radius = Math.max(3, Math.round(width * 0.035));
  const radiusEnd = Math.round(radius * 1.8);
  const frame1 = Math.round(width * 0.08);
  const frame2 = Math.round(width * 0.105);
  const crescent = Math.max(8, Math.round(width * 0.14));
  const titleSize = Math.round(width * 0.2);
  const labelSize = Math.max(6, Math.round(width * 0.065));
  const showLatin = width >= 70 && !isRTL(language);
  const corners = {
    borderTopStartRadius: radius,
    borderBottomStartRadius: radius,
    borderTopEndRadius: radiusEnd,
    borderBottomEndRadius: radiusEnd,
  };

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={style.arabicShort}
      style={[{ width, height, backgroundColor: style.color, overflow: 'hidden' }, corners]}
    >
      <View
        style={{
          position: 'absolute',
          start: 0,
          top: 0,
          bottom: 0,
          width: '6%',
          backgroundColor: COVER_COLORS.spine,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: frame1,
          bottom: frame1,
          start: frame1,
          end: frame1,
          borderWidth: 1,
          borderColor: COVER_COLORS.frameOuter,
          borderRadius: 2,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: frame2,
          bottom: frame2,
          start: frame2,
          end: frame2,
          borderWidth: 1,
          borderColor: COVER_COLORS.frameInner,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          start: 0,
          end: 0,
          alignItems: 'center',
          justifyContent: 'center',
          gap: Math.round(width * 0.05),
          paddingHorizontal: '14%',
        }}
      >
        <Svg width={crescent} height={crescent} viewBox="54 0.2 24 24">
          <Path d={CRESCENT} fill={COVER_COLORS.crescent} />
        </Svg>
        <ArabicText
          font="amiri"
          weight="bold"
          size={titleSize}
          leading={1.3}
          style={{ textAlign: 'center', color: COVER_COLORS.title }}
          numberOfLines={3}
          maxFontSizeMultiplier={1}
        >
          {style.arabicShort}
        </ArabicText>
        {showLatin ? (
          <AppText
            weight="semibold"
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={{
              fontSize: labelSize,
              letterSpacing: labelSize * 0.14,
              textTransform: 'uppercase',
              color: COVER_COLORS.label,
              textAlign: 'center',
            }}
          >
            {style.latinShort[language]}
          </AppText>
        ) : null}
      </View>
      {locked ? (
        <View
          style={[
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              start: 0,
              end: 0,
              backgroundColor: OVERLAY_COLORS.lockedCover,
            },
            corners,
          ]}
        />
      ) : null}
    </View>
  );
}
