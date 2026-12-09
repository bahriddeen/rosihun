import type { TFunction } from 'i18next';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, TextInput, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Tap } from '@/components/Pressable';
import type { HighlightColor } from '@/db/highlights';
import { startsRightToLeft, textAlignFor } from '@/lib/bidi';
import { isLayoutRTL } from '@/lib/direction';
import { uiFontFamily } from '@/theme/fonts';
import { HIGHLIGHT_COLOURS, READER_SWATCHES } from '@/theme/reader';
import { useColors } from '@/theme/useColors';

/** The longest note (letters). */
export const NOTE_MAX_LENGTH = 2000;

/** Closing without saving: a changed note asks first (Discard / Keep writing), an untouched one closes. */
export function confirmDiscard(t: TFunction, changed: boolean, discard: () => void) {
  if (!changed) return discard();
  Alert.alert(t('notes.discardTitle'), t('notes.discardBody'), [
    { text: t('notes.keepWriting'), style: 'cancel' },
    { text: t('notes.discard'), style: 'destructive', onPress: discard },
  ]);
}

/** Spaces alone are not a change. */
export const noteChanged = (initial: string, now: string) => initial.trim() !== now.trim();

export type NoteEditorProps = {
  /** The highlighted text the note is about. */
  quote: string;
  color: HighlightColor;
  /** The note so far ('' for a new one). */
  note: string;
  /** Saves; an empty note keeps a plain highlight. The editor waits for it before Save works again. */
  onSave: (color: HighlightColor, note: string) => Promise<void>;
  onCancel: () => void;
  /** Told of every change to the note's text (the phone's sheet asks before throwing it away). */
  onChangeNote?: (note: string) => void;
  /** Editing a saved highlight: Delete removes it, note and all. */
  onDelete?: () => void;
  /** The smaller card of the tablet's side panel (Tab-Reader.dc.html), with its own title. */
  compact?: boolean;
  title?: string;
};

/**
 * Writes or edits the note of a highlight (AR-Reader.dc.html, Tab-Reader.dc.html): the quote with a
 * bar on its start side, the note, its highlight colour, Save and Cancel (and Delete when editing).
 */
export function NoteEditor({
  quote,
  color: initialColor,
  note: initialNote,
  onSave,
  onCancel,
  onChangeNote,
  onDelete,
  compact = false,
  title,
}: NoteEditorProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  const [note, setNote] = useState(initialNote);
  const [color, setColor] = useState<HighlightColor>(initialColor);
  const [saving, setSaving] = useState(false);
  // A second tap arrives before the re-render that disables Save: the ref stops it.
  const busy = useRef(false);

  const save = () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    onSave(color, note.trim()).finally(() => {
      busy.current = false;
      setSaving(false);
    });
  };

  const arabicQuote = startsRightToLeft(quote);
  // The bar marks where the quote begins: the right edge for Arabic, the left for Latin text.
  const barOnEnd = arabicQuote !== isLayoutRTL();
  const swatch = compact ? 24 : 34;
  const buttonHeight = compact ? 34 : 46;
  return (
    <View
      style={
        compact
          ? { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 16, padding: 12 }
          : undefined
      }
    >
      {title ? (
        <AppText weight="semibold" size={12} style={{ color: colors.primary, marginBottom: 6 }}>
          {title}
        </AppText>
      ) : null}
      <View
        testID="note-quote"
        style={{
          ...(barOnEnd ? { borderEndWidth: 3 } : { borderStartWidth: 3 }),
          borderColor: colors.accent,
          paddingVertical: compact ? 4 : 6,
          paddingHorizontal: 12,
        }}
      >
        {arabicQuote ? (
          <ArabicText
            font="naskh"
            size={compact ? 15 : 17}
            leading={1.8}
            numberOfLines={4}
            style={{ color: colors.ink2 }}
          >
            {quote}
          </ArabicText>
        ) : (
          <AppText size={compact ? 14 : 15} numberOfLines={4} style={{ color: colors.ink2 }}>
            {quote}
          </AppText>
        )}
      </View>
      {/* The box draws the border: a field with its own border keeps Android's underline. */}
      <View
        testID="note-field-box"
        style={{
          marginTop: compact ? 8 : 10,
          height: compact ? 72 : 84,
          borderWidth: 1,
          borderColor: colors.line,
          borderRadius: compact ? 10 : 12,
          overflow: 'hidden',
        }}
      >
        <TextInput
          accessibilityLabel={t('notes.field')}
          placeholder={t('notes.placeholder')}
          placeholderTextColor={colors.ink2}
          value={note}
          onChangeText={(text) => {
            setNote(text);
            onChangeNote?.(text);
          }}
          multiline
          maxLength={NOTE_MAX_LENGTH}
          underlineColorAndroid="transparent"
          textAlignVertical="top"
          style={{
            flex: 1,
            paddingHorizontal: compact ? 10 : 12,
            paddingVertical: compact ? 8 : 10,
            fontFamily: uiFontFamily(language, 'regular'),
            fontSize: compact ? 14 : 16,
            color: colors.ink,
            textAlign: textAlignFor(note),
          }}
        />
      </View>
      <View
        className="flex-row items-center justify-between"
        style={{ marginTop: compact ? 8 : 12, gap: 8, flexWrap: 'wrap' }}
      >
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('notes.colourGroup')}
          className="flex-row"
          style={{ gap: compact ? 2 : 6 }}
        >
          {HIGHLIGHT_COLOURS.map((name, index) => {
            const checked = color === index;
            return (
              <Tap
                key={name}
                role="radio"
                checked={checked}
                label={t(`notes.${name}`)}
                onPress={() => setColor(index as HighlightColor)}
                className="items-center justify-center"
                // The ring (2 pt gap in the page colour, then 2 pt primary) sits around the swatch.
                style={{
                  width: swatch + 8,
                  height: swatch + 8,
                  borderRadius: (swatch + 8) / 2,
                  borderWidth: 2,
                  borderColor: checked ? colors.primary : 'transparent',
                }}
              >
                <View
                  style={{
                    width: swatch,
                    height: swatch,
                    borderRadius: swatch / 2,
                    backgroundColor: READER_SWATCHES[index],
                  }}
                />
              </Tap>
            );
          })}
        </View>
        <View className="flex-row items-center" style={{ gap: 6 }}>
          {/* On a phone the sheet's close button cancels (AR-Reader.dc.html has Save only). */}
          {compact ? (
            <Tap
              label={t('common.cancel')}
              onPress={() => confirmDiscard(t, noteChanged(initialNote, note), onCancel)}
              className="items-center justify-center"
              style={{ height: buttonHeight, paddingHorizontal: 12, borderRadius: 10 }}
            >
              <AppText weight="semibold" size={13} className="text-ink2">
                {t('common.cancel')}
              </AppText>
            </Tap>
          ) : null}
          <Tap
            label={t('notes.save')}
            onPress={save}
            disabled={saving}
            className="items-center justify-center bg-primary"
            style={{
              height: buttonHeight,
              paddingHorizontal: compact ? 14 : 26,
              borderRadius: compact ? 10 : 12,
              opacity: saving ? 0.6 : 1,
            }}
          >
            <AppText weight="semibold" size={compact ? 13 : 16} className="text-on-primary">
              {t('notes.save')}
            </AppText>
          </Tap>
        </View>
      </View>
      {onDelete ? (
        <Tap
          label={t('notes.delete')}
          onPress={onDelete}
          className="flex-row items-center self-start"
          style={{ minHeight: 40, marginTop: 4 }}
        >
          <AppText weight="semibold" size={compact ? 13 : 14} style={{ color: colors.wrongInk }}>
            {t('notes.delete')}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}
