import { screen } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';

import { renderWithProviders } from '@/test-utils/render';

import { AppText } from '../AppText';
import { Screen } from '../Screen';

describe('Screen', () => {
  test('the footer bar reaches both edges: it draws its own padding (TestBuilder.dc.html)', async () => {
    await renderWithProviders(
      <Screen footer={<View testID="bar" />}>
        <AppText>Body</AppText>
      </Screen>,
    );
    const frame = StyleSheet.flatten(screen.getByTestId('screen-footer').props.style) ?? {};
    expect(frame.paddingHorizontal ?? 0).toBe(0);
    expect(frame.paddingVertical ?? 0).toBe(0);
    expect(screen.getByTestId('bar')).toBeTruthy();
  });
});
