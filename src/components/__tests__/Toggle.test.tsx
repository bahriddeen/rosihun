import { screen } from '@testing-library/react-native';

import { useSettings } from '@/stores/settings';
import { renderWithProviders } from '@/test-utils/render';
import { colorsFor } from '@/theme/tokens';

import { Toggle } from '../Toggle';

afterEach(() => useSettings.setState({ theme: 'system' }));

const props = () => screen.getByLabelText('Harakat').props;

describe('Toggle', () => {
  test('light: a white knob on the pale track', async () => {
    useSettings.setState({ theme: 'light' });
    await renderWithProviders(<Toggle value={false} onValueChange={jest.fn()} label="Harakat" />);
    expect(props().thumbTintColor).toBe(colorsFor('light').surface);
  });

  test('dark: a light knob on a mid-grey track, so a switch that is off can be seen', async () => {
    useSettings.setState({ theme: 'dark' });
    await renderWithProviders(<Toggle value={false} onValueChange={jest.fn()} label="Harakat" />);
    const dark = colorsFor('dark');
    expect(props().thumbTintColor).toBe(dark.ink);
    expect(props().tintColor).toBe(dark.lineStrong);
  });
});
