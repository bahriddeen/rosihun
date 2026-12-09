import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isLayoutRTL } from '@/lib/direction';
import { TABLET_MIN_WIDTH } from '@/lib/layout';
import { OVERLAY_COLORS } from '@/theme/tokens';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export type SheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  testID?: string;
  /** The sheet has a text field: it rises above the keyboard. */
  avoidKeyboard?: boolean;
  /** false: the content scrolls itself (a list), so the sheet must not wrap it in a second scroller. */
  scroll?: boolean;
};

const SIDE_SHEET_WIDTH = 400;
const ALL_ORIENTATIONS = [
  'portrait',
  'portrait-upside-down',
  'landscape',
  'landscape-left',
  'landscape-right',
] as const;

/**
 * A panel over the screen: slides up from the bottom on phones (radius 24), and sits at the end edge
 * on tablets. Tapping the dimmed background, the close button or Android's back button closes it.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  testID,
  avoidKeyboard,
  scroll = true,
}: SheetProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const side = width >= TABLET_MIN_WIDTH;
  // The side sheet sits at the end edge: the right, or the left in Arabic.
  const endInset = isLayoutRTL() ? insets.left : insets.right;
  return (
    <Modal
      testID="sheet-modal"
      visible={visible}
      transparent
      animationType={side ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
      // iOS shows a modal upright only unless told otherwise: a sideways phone or iPad turned upright.
      supportedOrientations={ALL_ORIENTATIONS}
    >
      <KeyboardAvoidingView
        enabled={!!avoidKeyboard}
        behavior="padding"
        className={side ? 'flex-1 flex-row' : 'flex-1 justify-end'}
        testID={testID}
      >
        <Pressable
          testID="sheet-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
            backgroundColor: OVERLAY_COLORS.scrim,
          }}
        />
        {side ? <View className="flex-1" pointerEvents="none" /> : null}
        <View
          accessibilityViewIsModal
          testID="sheet-panel"
          className="bg-surface"
          // A modal sits outside the app's safe-area frame: it keeps clear of the camera itself.
          style={
            side
              ? {
                  width: SIDE_SHEET_WIDTH + endInset,
                  borderTopStartRadius: 24,
                  borderBottomStartRadius: 24,
                  paddingTop: insets.top + 12,
                  paddingBottom: insets.bottom + 12,
                  paddingEnd: endInset,
                }
              : {
                  maxHeight: '90%',
                  borderTopStartRadius: 24,
                  borderTopEndRadius: 24,
                  paddingTop: 8,
                  paddingBottom: insets.bottom + 12,
                  // Insets are physical sides.
                  paddingLeft: insets.left,
                  paddingRight: insets.right,
                }
          }
        >
          {side ? null : (
            <View
              className="self-center bg-line"
              style={{ width: 36, height: 4, borderRadius: 2, marginBottom: 8 }}
            />
          )}
          <View
            className="flex-row items-center"
            style={{ paddingHorizontal: 20, minHeight: 44, gap: 8 }}
          >
            <AppText
              accessibilityRole="header"
              weight="semibold"
              size={17}
              className="flex-1 text-ink"
            >
              {title ?? ''}
            </AppText>
            <IconButton
              icon="close"
              label={t('common.close')}
              onPress={onClose}
              size={36}
              variant="outline"
            />
          </View>
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8 }}
            >
              {children}
            </ScrollView>
          ) : (
            // Shrinks to the sheet's height (or fills the side sheet), so the content's list scrolls.
            <View
              testID="sheet-body"
              style={[
                { paddingHorizontal: 20, paddingTop: 8 },
                side ? { flex: 1 } : { flexShrink: 1 },
              ]}
            >
              {children}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
