import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { renderWithProviders } from '@/test-utils/render';

import { NoteSheet } from '../NoteSheet';

describe('NoteSheet', () => {
  test('shows the editor in a sheet with its title; closing it cancels', async () => {
    const onCancel = jest.fn();
    await renderWithProviders(
      <NoteSheet
        visible
        title="Izoh qöşiş"
        quote="مِقْدَارُ"
        color={1}
        note=""
        onSave={jest.fn(async () => {})}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('header', { name: 'Izoh qöşiş' })).toBeTruthy();
    expect(screen.getByLabelText('Izoh matni')).toBeTruthy();
    // Rising above the keyboard is checked on the emulator (Jest has no keyboard).
    expect(screen.getByTestId('note-sheet')).toBeTruthy();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Yopiş' }).at(-1)!);
    expect(onCancel).toHaveBeenCalled();
  });

  test('closing a changed note asks first; an untouched one closes at once', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onCancel = jest.fn();
    await renderWithProviders(
      <NoteSheet
        visible
        title="Izohni tahrirlaş"
        quote="مِقْدَارُ"
        color={1}
        note="eski"
        onSave={jest.fn(async () => {})}
        onCancel={onCancel}
      />,
    );
    // The close button, a tap on the dimmed area and Android's Back all close the sheet the same way.
    const close = () => fireEvent.press(screen.getAllByRole('button', { name: 'Yopiş' }).at(-1)!);
    await close();
    expect(alert).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);

    await fireEvent.changeText(screen.getByLabelText('Izoh matni'), 'eski va yangi');
    await close();
    expect(onCancel).toHaveBeenCalledTimes(1);
    const [title, body, buttons = []] = alert.mock.calls[0] ?? [];
    expect(title).toBe('Özgarişlardan voz keçasizmi?');
    expect(body).toBe('Bu izohga yozganlaringiz saqlanmaydi.');
    expect(buttons.map((b) => b.text)).toEqual(['Yozişda davom etiş', 'Voz keçiş']);
    expect(buttons[0]).toMatchObject({ style: 'cancel' });
    await act(async () => {
      buttons.find((b) => b.style === 'destructive')?.onPress?.();
    });
    expect(onCancel).toHaveBeenCalledTimes(2);
    alert.mockRestore();
  });

  test('hidden: nothing is shown', async () => {
    await renderWithProviders(
      <NoteSheet
        visible={false}
        title="Izoh qöşiş"
        quote="مِقْدَارُ"
        color={1}
        note=""
        onSave={jest.fn(async () => {})}
        onCancel={jest.fn()}
      />,
    );
    expect(screen.queryByLabelText('Izoh matni')).toBeNull();
  });
});
