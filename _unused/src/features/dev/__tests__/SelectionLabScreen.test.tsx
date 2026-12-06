import { fireEvent, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import { isProductionBuild } from '@/lib/sentry';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';
import { sendFromPage } from '@/test-utils/webview';

import { SelectionLabScreen } from '../SelectionLabScreen';

jest.mock('@/lib/sentry', () => ({
  ...jest.requireActual<object>('@/lib/sentry'),
  isProductionBuild: jest.fn(() => false),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const PAGE = 'selection-lab-page';
const rect = { x: 40, y: 120, width: 60, height: 28 };
const BUTTONS = [
  'Sariq bilan belgilaş',
  'Yaşil bilan belgilaş',
  'Kök bilan belgilaş',
  'Puşti bilan belgilaş',
  'Izoh',
  'Nusxa oliş',
];

const open = () =>
  renderRoutes(
    { index: () => null, 'dev/selection': SelectionLabScreen },
    { initialUrl: '/dev/selection' },
  );

describe('SelectionLabScreen', () => {
  beforeEach(() => jest.mocked(isProductionBuild).mockReturnValue(false));

  test('the page turns the system selection menu off (iOS under Jest)', async () => {
    await open();
    const page = screen.getByTestId(PAGE);
    expect(page.props.menuItems).toEqual([]);
    expect(page.props.suppressMenuItems).toEqual(expect.arrayContaining(['copy', 'lookup']));
  });

  test('a selection shows the toolbar: four colours, Note and Copy', async () => {
    await open();
    for (const name of BUTTONS) expect(screen.queryByRole('button', { name })).toBeNull();
    await sendFromPage(screen, { type: 'selection', text: 'مَسْحِ', rect }, PAGE);
    for (const name of BUTTONS) expect(screen.getByRole('button', { name })).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Copy puts the selected text on the clipboard', async () => {
    await open();
    await sendFromPage(screen, { type: 'selection', text: 'مَسْحِ', rect }, PAGE);
    await fireEvent.press(screen.getByRole('button', { name: 'Nusxa oliş' }));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('مَسْحِ');
  });

  test('an empty selection hides the toolbar', async () => {
    await open();
    await sendFromPage(screen, { type: 'selection', text: 'مَسْحِ', rect }, PAGE);
    await sendFromPage(screen, { type: 'selection', text: '', rect: null }, PAGE);
    expect(screen.queryByRole('button', { name: 'Nusxa oliş' })).toBeNull();
  });

  test('a message that is not a selection is ignored', async () => {
    await open();
    await sendFromPage(screen, { type: 'other' }, PAGE);
    expect(screen.queryByRole('button', { name: 'Nusxa oliş' })).toBeNull();
  });

  test('the production app never shows it', async () => {
    jest.mocked(isProductionBuild).mockReturnValue(true);
    await open();
    expect(screen).toHavePathname('/');
  });
});
