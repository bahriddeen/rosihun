import { Sheet } from '@/components/Sheet';

import { NoteEditor, type NoteEditorProps } from './NoteEditor';

export type NoteSheetProps = Omit<NoteEditorProps, 'compact' | 'title'> & {
  visible: boolean;
  title: string;
};

/** The note editor on a phone: a sheet from the bottom that rises above the keyboard (AR-Reader.dc.html). */
export function NoteSheet({ visible, title, onCancel, ...editor }: NoteSheetProps) {
  return (
    <Sheet visible={visible} onClose={onCancel} title={title} avoidKeyboard testID="note-sheet">
      <NoteEditor {...editor} onCancel={onCancel} />
    </Sheet>
  );
}
