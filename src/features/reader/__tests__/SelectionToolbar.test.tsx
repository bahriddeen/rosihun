import { fireEvent, screen } from '@testing-library/react-native';

import { expectEveryPressableLabelled, expectTouchTargetsAtLeast44 } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { SelectionToolbar } from '../SelectionToolbar';

describe('SelectionToolbar', () => {
  test('a new selection: four colours, Note and Copy, all labelled', async () => {
    const onColour = jest.fn();
    const onCopy = jest.fn();
    await renderWithProviders(
      <SelectionToolbar onColour={onColour} onNote={jest.fn()} onCopy={onCopy} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Kök bilan belgilaş' }));
    expect(onColour).toHaveBeenCalledWith('blue');
    await fireEvent.press(screen.getByRole('button', { name: 'Nusxa oliş' }));
    expect(onCopy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Izoh' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Öçiriş' })).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('text that cannot be highlighted (the footnotes) can only be copied', async () => {
    await renderWithProviders(<SelectionToolbar onCopy={jest.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Nusxa oliş' })).toBeTruthy();
  });

  test('a highlight: its colour is ringed, and it can be deleted', async () => {
    const onDelete = jest.fn();
    await renderWithProviders(
      <SelectionToolbar
        current="green"
        onColour={jest.fn()}
        onCopy={jest.fn()}
        onDelete={onDelete}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Yaşil bilan belgilaş' }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByRole('button', { name: 'Sariq bilan belgilaş' }).props.accessibilityState,
    ).toMatchObject({ selected: false });
    expect(screen.getByTestId('swatch-ring-green')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Öçiriş' }));
    expect(onDelete).toHaveBeenCalled();
    expectEveryPressableLabelled(screen);
  });

  test('every button reaches 44 × 44 pt with its touch margin', async () => {
    await renderWithProviders(
      <SelectionToolbar
        onColour={jest.fn()}
        onNote={jest.fn()}
        onCopy={jest.fn()}
        onDelete={jest.fn()}
        current="yellow"
      />,
    );
    expectTouchTargetsAtLeast44(screen);
  });
});
