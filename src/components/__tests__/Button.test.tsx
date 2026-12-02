import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { Button } from '../Button';

describe('Button', () => {
  test('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Boşlaş" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('when disabled, does nothing and says so to screen readers', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Sotib oliş" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Sotib oliş' });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });
});
