import { fireEvent, screen } from '@testing-library/react-native';

import { AppText } from '@/components/AppText';
import { renderWithProviders } from '@/test-utils/render';

import { Sheet } from '../Sheet';

describe('Sheet', () => {
  test('shows its content only when visible', async () => {
    const view = await renderWithProviders(
      <Sheet visible={false} title="Til" onClose={jest.fn()}>
        <AppText>Özbekça</AppText>
      </Sheet>,
    );
    expect(screen.queryByText('Özbekça')).toBeNull();
    await view.rerender(
      <Sheet visible title="Til" onClose={jest.fn()}>
        <AppText>Özbekça</AppText>
      </Sheet>,
    );
    expect(screen.getByText('Özbekça')).toBeTruthy();
  });

  test('the close button closes it', async () => {
    const onClose = jest.fn();
    await renderWithProviders(
      <Sheet visible title="Til" onClose={onClose}>
        <AppText>Özbekça</AppText>
      </Sheet>,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Yopiş' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('closes when the dimmed background is tapped', async () => {
    const onClose = jest.fn();
    await renderWithProviders(
      <Sheet visible title="Til" onClose={onClose}>
        <AppText>Özbekça</AppText>
      </Sheet>,
    );
    // Hidden from screen readers behind the modal panel (they use the close button instead).
    fireEvent.press(screen.getByTestId('sheet-backdrop', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
