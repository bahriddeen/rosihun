import { screen } from '@testing-library/react-native';
import { Pressable } from 'react-native';

import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Segmented } from '@/components/Segmented';

import { expectEveryPressableLabelled } from '../a11y';
import { renderWithProviders } from '../render';

describe('expectEveryPressableLabelled', () => {
  test('passes when every control has a name', async () => {
    await renderWithProviders(
      <>
        <Button label="Boşlaş" onPress={jest.fn()} />
        <IconButton icon="search" label="Qidiriş" onPress={jest.fn()} />
        <Segmented
          label="Fon"
          options={[{ value: 'a', label: 'A' }]}
          value="a"
          onChange={jest.fn()}
        />
      </>,
    );
    expectEveryPressableLabelled(screen);
  });

  test('fails on a button with no name', async () => {
    await renderWithProviders(
      <Pressable accessibilityRole="button" testID="mute" onPress={jest.fn()} />,
    );
    expect(() => expectEveryPressableLabelled(screen)).toThrow(/mute/);
  });
});
