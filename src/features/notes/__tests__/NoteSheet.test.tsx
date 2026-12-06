import { fireEvent, screen } from '@testing-library/react-native';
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
