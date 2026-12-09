import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Sheet } from '@/components/Sheet';

import { confirmDiscard, NoteEditor, type NoteEditorProps, noteChanged } from './NoteEditor';

export type NoteSheetProps = Omit<NoteEditorProps, 'compact' | 'title'> & {
  visible: boolean;
  title: string;
};

/** The note editor on a phone: a sheet from the bottom that rises above the keyboard (AR-Reader.dc.html). */
export function NoteSheet({ visible, title, onCancel, ...editor }: NoteSheetProps) {
  const { t } = useTranslation();
  // The close button, a tap on the dimmed area and Android's Back would throw the typing away: ask first.
  const draft = useRef(editor.note);
  const close = () => confirmDiscard(t, noteChanged(editor.note, draft.current), onCancel);
  return (
    <Sheet visible={visible} onClose={close} title={title} avoidKeyboard testID="note-sheet">
      <NoteEditor
        {...editor}
        onCancel={onCancel}
        onChangeNote={(text) => {
          draft.current = text;
        }}
      />
    </Sheet>
  );
}
