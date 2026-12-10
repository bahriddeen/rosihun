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
  /** Highlight in a colour; absent for text that cannot be highlighted (the footnotes). */
  onColour?: (colour: HighlightColour) => void;
  /** An existing highlight: its colour, ringed. */
  current?: HighlightColour;
  onNote?: () => void;
  onCopy: () => void;
  /** An existing highlight can be deleted. */
  onDelete?: () => void;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
};

const BUTTON = { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' } as const;
/** The touch margin around each 34 pt button: 34 + 2 × 5 = 44 pt, the smallest comfortable target. */
const HIT = 5;

/**
 * The dark bar over selected text (Reader.dc.html): four highlight colours, a divider, "Note" and
 * Copy; for a highlight also Delete. It looks the same on white, sepia and dark pages.
 */
export function SelectionToolbar({
  onColour,
  current,
  onNote,
  onCopy,
  onDelete,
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
      {onColour ? (
        <>
          {HIGHLIGHT_COLOURS.map((colour, index) => {
            const selected = colour === current;
            return (
              <Tap
                key={colour}
                label={t('reader.toolbar.highlight', { colour: t(`notes.${colour}`) })}
                selected={current ? selected : undefined}
                onPress={() => onColour(colour)}
                hitSlop={HIT}
                style={BUTTON}
              >
                <View
                  testID={selected ? `swatch-ring-${colour}` : undefined}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    borderWidth: selected ? 2 : 0,
                    borderColor: READER_TOOLBAR.ink,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: READER_SWATCHES[index],
                    }}
                  />
                </View>
              </Tap>
            );
          })}
          <View
            style={{
              width: 1,
              height: 24,
              marginHorizontal: 4,
              backgroundColor: READER_TOOLBAR.divider,
            }}
          />
        </>
      ) : null}
      {onNote ? (
        <Tap
          testID="toolbar-note"
          label={t('reader.toolbar.note')}
          onPress={onNote}
          hitSlop={HIT}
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
      ) : null}
      <Tap label={t('reader.toolbar.copy')} onPress={onCopy} hitSlop={HIT} style={BUTTON}>
        <Icon name="copy" size={17} color={READER_TOOLBAR.ink} />
      </Tap>
      {onDelete ? (
        <Tap label={t('reader.toolbar.delete')} onPress={onDelete} hitSlop={HIT} style={BUTTON}>
          <Icon name="trash" size={17} color={READER_TOOLBAR.ink} />
        </Tap>
      ) : null}
    </View>
  );
}
