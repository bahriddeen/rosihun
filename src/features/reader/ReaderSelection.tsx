import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Alert, BackHandler, Platform, View } from 'react-native';

import { AppText } from '@/components/AppText';
import type { BookId } from '@/content/schema/book';
import {
  addHighlight,
  deleteHighlight,
  type Highlight,
  type HighlightColor,
  updateHighlight,
} from '@/db/highlights';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';
import { HIGHLIGHT_COLOURS, type HighlightColour, READER_TOOLBAR } from '@/theme/reader';

import type { Anchor, AppToPage, Rect } from './bridge';
import { systemShowsCopyNotice } from './copyNotice';
import { SelectionToolbar } from './SelectionToolbar';
import { physicalLeft, toolbarPosition } from './toolbarPosition';

/** What the toolbar is about: text just selected, or a highlight that was tapped. */
export type ToolbarTarget =
  | { kind: 'selection'; anchor: Anchor | null; text: string; rect: Rect | null }
  | { kind: 'highlight'; highlight: Highlight; rect: Rect };

/** How long "Copied" stays on screen (where the phone shows no notice of its own). */
export const COPIED_MS = 1500;

const colourIndex = (colour: HighlightColour) =>
  HIGHLIGHT_COLOURS.indexOf(colour) as HighlightColor;

type ReaderSelectionProps = {
  bookId: BookId;
  chapterId: string;
  target: ToolbarTarget | null;
  onClose: () => void;
  /** Sends a message to the page (clearSelection). */
  send: (message: AppToPage) => void;
  /** Note: write a note on the selection, or edit the tapped highlight's. */
  onNote: (target: ToolbarTarget) => void;
};

/**
 * The selection toolbar over the reader's text (decision A: our toolbar, the system menu is off) and
 * what its buttons do: highlight, note, copy, recolour or delete a highlight. Back first clears a
 * selection.
 * Fills the text area; lets touches through except on the toolbar.
 */
export function ReaderSelection({
  bookId,
  chapterId,
  target,
  onClose,
  send,
  onNote,
}: ReaderSelectionProps) {
  const { t } = useTranslation();
  const userDb = useUserDb();
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = () => {
    if (target?.kind === 'selection') send({ type: 'clearSelection' });
    onClose();
  };

  useEffect(() => {
    if (!target) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (target.kind === 'selection') send({ type: 'clearSelection' });
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [target, send, onClose]);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  const run = (task: () => Promise<void>, context: string) => {
    task().then(notifyUserDataChanged, (error: unknown) => reportError(error, context));
  };

  const onColour = (colour: HighlightColour) => {
    if (target?.kind === 'selection' && target.anchor) {
      const anchor = target.anchor;
      run(async () => {
        await addHighlight(userDb, { bookId, chapterId, anchor, color: colourIndex(colour) });
        track('highlight_saved', { note: false });
      }, 'reader.addHighlight');
    } else if (target?.kind === 'highlight') {
      const { id } = target.highlight;
      run(() => updateHighlight(userDb, id, { color: colourIndex(colour) }), 'reader.recolour');
    }
    close();
  };

  const onCopy = () => {
    const text =
      target?.kind === 'highlight' ? target.highlight.anchor.quote : (target?.text ?? '');
    Clipboard.setStringAsync(text).then(
      () => {
        if (systemShowsCopyNotice(Platform.OS, Platform.Version)) return;
        setCopied(true);
        AccessibilityInfo.announceForAccessibility(t('reader.copied'));
        if (copiedTimer.current) clearTimeout(copiedTimer.current);
        copiedTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
      },
      (error: unknown) => reportError(error, 'reader.copy'),
    );
    close();
  };

  const onNoteTap = () => {
    const subject = target;
    close();
    if (subject) onNote(subject);
  };

  const onDelete = () => {
    if (target?.kind !== 'highlight') return;
    const { id, note } = target.highlight;
    const remove = () => run(() => deleteHighlight(userDb, id), 'reader.deleteHighlight');
    close();
    if (note && note.trim()) {
      Alert.alert(t('reader.deleteTitle'), t('reader.deleteBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('reader.toolbar.delete'), style: 'destructive', onPress: remove },
      ]);
    } else remove();
  };

  const rect = target?.rect ?? { x: (area?.width ?? 0) / 2, y: 80, width: 0, height: 0 };
  const position = area && size ? toolbarPosition(rect, area, size) : null;
  const canHighlight =
    target?.kind === 'highlight' || (target?.kind === 'selection' && !!target.anchor);
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      onLayout={(event) => setArea(event.nativeEvent.layout)}
    >
      {target ? (
        <SelectionToolbar
          onColour={canHighlight ? onColour : undefined}
          onNote={canHighlight ? onNoteTap : undefined}
          current={
            target.kind === 'highlight' ? HIGHLIGHT_COLOURS[target.highlight.color] : undefined
          }
          onCopy={onCopy}
          onDelete={target.kind === 'highlight' ? onDelete : undefined}
          onLayout={(event) => setSize(event.nativeEvent.layout)}
          // Physical left / top: the page reports where the selection is on screen. Hidden until measured.
          style={{
            position: 'absolute',
            ...physicalLeft(position?.left ?? 0),
            top: position?.top ?? 0,
            opacity: position ? 1 : 0,
          }}
        />
      ) : null}
      {copied ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', bottom: 16, left: 0, right: 0, alignItems: 'center' }}
        >
          <View
            style={{
              backgroundColor: READER_TOOLBAR.bg,
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}
          >
            <AppText weight="semibold" size={13} style={{ color: READER_TOOLBAR.ink }}>
              {t('reader.copied')}
            </AppText>
          </View>
        </View>
      ) : null}
    </View>
  );
}
