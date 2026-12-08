import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type GestureResponderEvent, View } from 'react-native';

import { isLayoutRTL } from '@/lib/direction';
import type { ReaderColors } from '@/theme/reader';

export type ReaderSliderProps = {
  /** How far through the chapter, 0–1. */
  progress: number;
  page: number;
  pages: number;
  /** Called with the share of the chapter to go to, 0–1, when a tap or drag ends. */
  onSeek: (progress: number) => void;
  colors: ReaderColors;
};

const THUMB = 16;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The chapter slider of the reader's bottom bar (Reader.dc.html): a 4 pt track with the read part in the
 * primary colour and a 16 pt thumb. Tap or drag to jump; screen readers move one page per swipe. It
 * runs from the start edge, so it fills from the right in Arabic.
 */
export function ReaderSlider({ progress, page, pages, onSeek, colors }: ReaderSliderProps) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const shown = clamp(dragging ?? progress);

  const shareAt = (event: GestureResponderEvent) => {
    if (width <= 0) return shown;
    const share = clamp(event.nativeEvent.locationX / width);
    return isLayoutRTL() ? 1 - share : share;
  };
  const seekPage = (target: number) => {
    if (pages <= 1) return;
    const next = Math.min(pages, Math.max(1, target));
    onSeek((next - 1) / (pages - 1));
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('reader.position')}
      accessibilityValue={{ text: t('reader.page', { page, pages }) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') seekPage(page + 1);
        if (event.nativeEvent.actionName === 'decrement') seekPage(page - 1);
      }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      // locationX is measured from the view under the finger: the handle and track must not be it.
      pointerEvents="box-only"
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => setDragging(shareAt(event))}
      onResponderMove={(event) => setDragging(shareAt(event))}
      onResponderRelease={(event) => {
        setDragging(null);
        onSeek(shareAt(event));
      }}
      onResponderTerminate={() => setDragging(null)}
      style={{ height: 32, justifyContent: 'center' }}
    >
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.line }}>
        <View
          testID="reader-slider-fill"
          className="bg-primary"
          style={{
            position: 'absolute',
            start: 0,
            top: 0,
            bottom: 0,
            borderRadius: 2,
            width: `${shown * 100}%`,
          }}
        />
      </View>
      <View
        className="border-primary"
        style={{
          position: 'absolute',
          start: `${shown * 100}%`,
          marginStart: -THUMB / 2,
          width: THUMB,
          height: THUMB,
          borderRadius: THUMB / 2,
          borderWidth: 1.5,
          backgroundColor: colors.bg,
        }}
      />
    </View>
  );
}
