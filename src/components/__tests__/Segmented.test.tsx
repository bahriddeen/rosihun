import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { Segmented } from '../Segmented';

const OPTIONS = [
  { value: 'light', label: 'Oq' },
  { value: 'sepia', label: 'Sepiya' },
  { value: 'dark', label: 'Tun' },
] as const;

describe('Segmented', () => {
  test('marks the current choice as selected', async () => {
    await renderWithProviders(
      <Segmented label="Fon" options={OPTIONS} value="sepia" onChange={jest.fn()} />,
    );
    expect(screen.getByRole('radio', { name: 'Sepiya' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Oq' })).not.toBeSelected();
  });

  test('reports the tapped value', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <Segmented label="Fon" options={OPTIONS} value="sepia" onChange={onChange} />,
    );
    fireEvent.press(screen.getByRole('radio', { name: 'Tun' }));
    expect(onChange).toHaveBeenCalledWith('dark');
  });
});
