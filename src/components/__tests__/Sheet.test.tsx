import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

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

  test('opening it never turns a sideways iPhone or iPad upright (iOS modals allow only upright by default)', async () => {
    await renderWithProviders(
      <Sheet visible title="Til" onClose={jest.fn()} testID="language-sheet">
        <AppText>Özbekça</AppText>
      </Sheet>,
    );
    expect(screen.getByTestId('sheet-modal').props.supportedOrientations).toEqual(
      expect.arrayContaining(['portrait', 'landscape-left', 'landscape-right']),
    );
  });

  test('on a sideways iPhone the side sheet keeps clear of the camera', async () => {
    await renderWithProviders(
      <Sheet visible title="Til" onClose={jest.fn()}>
        <AppText>Özbekça</AppText>
      </Sheet>,
      { layout: { width: 874, height: 402 }, insets: { top: 0, left: 62, right: 62, bottom: 21 } },
    );
    expect(StyleSheet.flatten(screen.getByTestId('sheet-panel').props.style)).toMatchObject({
      width: 462,
      paddingEnd: 62,
    });
  });

  test('a bottom sheet keeps clear of the camera on both sides', async () => {
    await renderWithProviders(
      <Sheet visible title="Til" onClose={jest.fn()}>
        <AppText>Özbekça</AppText>
      </Sheet>,
      { layout: { width: 667, height: 375 }, insets: { top: 0, left: 44, right: 44, bottom: 21 } },
    );
    expect(StyleSheet.flatten(screen.getByTestId('sheet-panel').props.style)).toMatchObject({
      paddingLeft: 44,
      paddingRight: 44,
    });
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
