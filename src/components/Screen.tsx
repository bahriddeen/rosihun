import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { TABLET_MIN_WIDTH } from '@/lib/layout';

/** Widest the content of a single-column screen gets on tablets, so lines stay readable. */
export const MAX_CONTENT_WIDTH = 720;

export type ScreenProps = {
  children: ReactNode;
  /** Scroll the content (most screens); false for screens that lay out their own lists. */
  scroll?: boolean;
  /** Safe-area edges to pad. Tab screens leave the bottom to the tab bar. */
  edges?: readonly Edge[];
  /** The design's 20 pt side padding. */
  padded?: boolean;
  /** A fixed bar under the scroll area, edge to edge; it draws its own padding (the phone test builder). */
  footer?: ReactNode;
  testID?: string;
};

/** The frame of every screen: safe areas, the page background, optional scrolling, readable width on tablets. */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  padded = true,
  footer,
  testID,
}: ScreenProps) {
  const { width } = useWindowDimensions();
  const capped = width >= TABLET_MIN_WIDTH;
  const column = {
    width: '100%' as const,
    maxWidth: capped ? MAX_CONTENT_WIDTH : undefined,
    alignSelf: 'center' as const,
    paddingHorizontal: padded ? 20 : 0,
  };
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-bg" testID={testID}>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={column}>{children}</View>
        </ScrollView>
      ) : (
        <View className="flex-1" style={column}>
          {children}
        </View>
      )}
      {footer ? <View testID="screen-footer">{footer}</View> : null}
    </SafeAreaView>
  );
}
