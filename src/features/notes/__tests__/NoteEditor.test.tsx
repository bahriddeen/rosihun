import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';

import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { NOTE_MAX_LENGTH, NoteEditor } from '../NoteEditor';

const QUOTE = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ';

function renderEditor(props: Partial<Parameters<typeof NoteEditor>[0]> = {}) {
  const onSave = jest.fn(async () => {});
  const onCancel = jest.fn();
  const result = renderWithProviders(
    <NoteEditor quote={QUOTE} color={0} note="" onSave={onSave} onCancel={onCancel} {...props} />,
  );
  return { onSave, onCancel, result };
}

const field = () => screen.getByLabelText('Izoh matni');

describe('NoteEditor', () => {
  test('shows the quote, the note field, four colours (the current one checked) and Save', async () => {
    await renderEditor({ color: 2 }).result;
    expect(screen.getByText(QUOTE)).toBeTruthy();
    expect(field().props.maxLength).toBe(NOTE_MAX_LENGTH);
    expect(NOTE_MAX_LENGTH).toBe(2000);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.props.accessibilityLabel)).toEqual([
      'Sariq',
      'Yaşil',
      'Kök',
      'Puşti',
    ]);
    expect(screen.getByRole('radio', { name: 'Kök' }).props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(screen.getByRole('button', { name: 'Saqlaş' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Belgini öçiriş' })).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('Save sends the chosen colour and the note without surrounding spaces', async () => {
    const { onSave, result } = renderEditor();
    await result;
    await fireEvent.changeText(field(), '  Mash — boşning törtdan biri.  ');
    await fireEvent.press(screen.getByRole('radio', { name: 'Puşti' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Saqlaş' }));
    expect(onSave).toHaveBeenCalledWith(3, 'Mash — boşning törtdan biri.');
  });

  test('a double tap on Save saves once; Save is disabled while saving', async () => {
    let finish: () => void = () => undefined;
    const onSave = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await renderEditor({ onSave }).result;
    const save = screen.getByRole('button', { name: 'Saqlaş' });
    await fireEvent.press(save);
    await fireEvent.press(save);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Saqlaş' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await act(async () => finish());
  });

  test('editing: the note is filled in, and Delete is offered', async () => {
    const onDelete = jest.fn();
    await renderEditor({ note: 'Avval öqilgan', onDelete }).result;
    expect(field().props.value).toBe('Avval öqilgan');
    await fireEvent.press(screen.getByRole('button', { name: 'Belgini öçiriş' }));
    expect(onDelete).toHaveBeenCalled();
  });

  test('phone: no Cancel button (the sheet closes); the tablet card has Cancel, which saves nothing', async () => {
    await renderEditor().result;
    expect(screen.queryByRole('button', { name: 'Bekor qiliş' })).toBeNull();
    const { onSave, onCancel, result } = renderEditor({ compact: true, title: 'Yangi izoh' });
    await result;
    await fireEvent.changeText(field(), '  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Bekor qiliş' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('tablet: Cancel on a changed note asks first, and Keep writing keeps it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { onSave, onCancel, result } = renderEditor({ compact: true, title: 'Yangi izoh' });
    await result;
    await fireEvent.changeText(field(), 'yozildi');
    await fireEvent.press(screen.getByRole('button', { name: 'Bekor qiliş' }));
    expect(onCancel).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    buttons.find((b) => b.style === 'cancel')?.onPress?.();
    expect(onCancel).not.toHaveBeenCalled();
    expect(field().props.value).toBe('yozildi');
    await act(async () => {
      buttons.find((b) => b.style === 'destructive')?.onPress?.();
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  test('the quote bar sits where the quote begins: the right edge for Arabic in an Uzbek UI', async () => {
    await renderEditor().result;
    const bar = StyleSheet.flatten(screen.getByTestId('note-quote').props.style);
    expect(bar.borderEndWidth).toBe(3);
    expect(bar.borderStartWidth).toBeUndefined();
    await renderEditor({ quote: 'Mash' }).result;
    expect(StyleSheet.flatten(screen.getByTestId('note-quote').props.style).borderStartWidth).toBe(
      3,
    );
  });

  test('the field has no Android underline: its border is drawn by the box around it', async () => {
    // A field with its own border keeps Android's underline (New Architecture), whatever
    // underlineColorAndroid says.
    await renderEditor().result;
    expect(field().props.underlineColorAndroid).toBe('transparent');
    expect(StyleSheet.flatten(field().props.style).borderWidth).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByTestId('note-field-box').props.style).borderWidth).toBe(
      1,
    );
  });

  test('a note starting with Arabic is right-aligned, a Latin one left-aligned', async () => {
    await renderEditor().result;
    await fireEvent.changeText(field(), 'مسح الرأس (mash)');
    expect(StyleSheet.flatten(field().props.style).textAlign).toBe('right');
    await fireEvent.changeText(field(), 'Mash (مسح)');
    expect(StyleSheet.flatten(field().props.style).textAlign).toBe('left');
  });
});
