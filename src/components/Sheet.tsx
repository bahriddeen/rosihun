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
  return (
    <Modal
      visible={visible}
      transparent
      animationType={side ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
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
          className="bg-surface"
          style={
            side
              ? {
                  width: SIDE_SHEET_WIDTH,
                  borderTopStartRadius: 24,
                  borderBottomStartRadius: 24,
                  paddingTop: insets.top + 12,
                  paddingBottom: insets.bottom + 12,
                }
              : {
                  maxHeight: '90%',
                  borderTopStartRadius: 24,
                  borderTopEndRadius: 24,
                  paddingTop: 8,
                  paddingBottom: insets.bottom + 12,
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
