import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { Rail } from '../Rail';

const TABLET = { width: 1194, height: 834 };

describe('Rail', () => {
  test('logo, five tabs (short Home label) and the Premium button', async () => {
    const onPremium = jest.fn();
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} onPremium={onPremium} />, {
      layout: TABLET,
    });
    expect(screen.getByLabelText('Rosihun')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Asosiy' })).toBeSelected();
    fireEvent.press(screen.getByRole('button', { name: 'Premium' }));
    expect(onPremium).toHaveBeenCalled();
    expectEveryPressableLabelled(screen);
  });

  test('compact below 560 px height: no logo, no Premium button', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} onPremium={jest.fn()} />, {
      layout: { width: 844, height: 390 },
    });
    expect(screen.queryByLabelText('Rosihun')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Premium' })).toBeNull();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });

  test('the tabs scroll, so none is cut off on a short screen with large text', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} onPremium={jest.fn()} />, {
      layout: { width: 844, height: 390 },
    });
    expect(within(screen.getByTestId('rail-scroll')).getAllByRole('tab')).toHaveLength(5);
  });

  test('each tab has the same fixed test ID as on the phone', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} onPremium={jest.fn()} />, {
      layout: TABLET,
    });
    expect(screen.getByTestId('tab-library')).toBeTruthy();
    expect(screen.getByTestId('tab-profile')).toBeTruthy();
  });

  test('no Premium button once Premium is unlocked', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} onPremium={undefined} />, {
      layout: TABLET,
    });
    expect(screen.queryByRole('button', { name: 'Premium' })).toBeNull();
  });

  test('the pill behind every tab stays a real Android view, so its rounded corners survive a switch', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} />);
    for (const name of ['index', 'library', 'tests', 'resources', 'profile'])
      expect(screen.getByTestId(`tab-pill-${name}`).props.collapsable).toBe(false);
  });

  test('the side insets are left to the app frame: the rail is 96 pt wide on a phone on its side', async () => {
    await renderWithProviders(<Rail active="index" onSelect={jest.fn()} />, {
      layout: { width: 844, height: 390 },
      insets: { top: 0, left: 59, right: 59, bottom: 21 },
    });
    expect(StyleSheet.flatten(screen.getByTestId('rail').props.style).width).toBe(96);
  });
});
