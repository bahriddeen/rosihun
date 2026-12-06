import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, type StyleProp, View, type ViewStyle } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import {
  HIGHLIGHT_COLOURS,
  type HighlightColour,
  READER_SWATCHES,
  READER_TOOLBAR,
} from '@/theme/reader';

export type SelectionToolbarProps = {
  onColour: (colour: HighlightColour) => void;
  onNote: () => void;
  onCopy: () => void;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
};

/**
 * The dark bar over selected text (Reader.dc.html): four highlight colours, a divider, "Note" and
 * Copy. It looks the same on white, sepia and dark pages.
 */
export function SelectionToolbar({
  onColour,
  onNote,
  onCopy,
  style,
  onLayout,
}: SelectionToolbarProps) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="toolbar"
      accessibilityLabel={t('reader.toolbar.label')}
      onLayout={onLayout}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          padding: 6,
          borderRadius: 14,
          backgroundColor: READER_TOOLBAR.bg,
          boxShadow: `0px 10px 24px ${READER_TOOLBAR.shadow}`,
        },
        style,
      ]}
    >
      {HIGHLIGHT_COLOURS.map((colour, index) => (
        <Tap
          key={colour}
          label={t('reader.toolbar.highlight', { colour: t(`notes.${colour}`) })}
          onPress={() => onColour(colour)}
          hitSlop={4}
          style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: READER_SWATCHES[index],
            }}
          />
        </Tap>
      ))}
      <View
        style={{
          width: 1,
          height: 24,
          marginHorizontal: 4,
          backgroundColor: READER_TOOLBAR.divider,
        }}
      />
      <Tap
        label={t('reader.toolbar.note')}
        onPress={onNote}
        hitSlop={4}
        style={{
          height: 34,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 8,
        }}
      >
        <Icon name="note" size={16} color={READER_TOOLBAR.ink} />
        <AppText weight="semibold" size={13} style={{ color: READER_TOOLBAR.ink }}>
          {t('reader.toolbar.note')}
        </AppText>
      </Tap>
      <Tap
        label={t('reader.toolbar.copy')}
        onPress={onCopy}
        hitSlop={4}
        style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="copy" size={17} color={READER_TOOLBAR.ink} />
      </Tap>
    </View>
  );
}
