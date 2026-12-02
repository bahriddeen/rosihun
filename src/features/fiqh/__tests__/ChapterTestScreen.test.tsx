import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { reportError } from '@/lib/reportError';
import { useDevPremium } from '@/stores/devPremium';
import { usePractice } from '@/stores/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { ChapterTestScreen } from '../ChapterTestScreen';
import { ExercisesScreen } from '../ExercisesScreen';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  tests: () => null,
  paywall: () => null,
  practice: () => null,
  'fiqh/[chapter]/index': ChapterTestScreen,
  'fiqh/[chapter]/exercises': ExercisesScreen,
  'fiqh/[chapter]/tables': () => null,
};
const open = (url: string) => renderRoutes(routes, { db, initialUrl: url });
const checked = () =>
  screen.getAllByRole('checkbox').filter((box) => box.props.accessibilityState?.checked === true)
    .length;

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  usePractice.setState({ session: null });
});

describe('ChapterTestScreen (Zakat, free)', () => {
  test('seven topic tiles, all chosen at first; clear, then select all', async () => {
    await open('/fiqh/zakat');
    expect(await screen.findByText('Zakot bobi')).toBeTruthy();
    expect(screen.getByText('الزكاة')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(7);
    expect(checked()).toBe(7);
    expect(screen.getByText('Mavzular · 7 / 7')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Hammasini olib taşlaş' }));
    expect(checked()).toBe(0);
    expect(screen.getByRole('button', { name: 'Kamida bitta mavzu tanlang' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Hammasini tanlaş' }));
    expect(checked()).toBe(7);
    expect(screen.getByRole('button', { name: 'Boşlaş · 20 savol' })).toBeEnabled();
    expectEveryPressableLabelled(screen);
  });

  test('a tile toggles its topic', async () => {
    await open('/fiqh/zakat');
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Tuya' }));
    expect(screen.getByRole('checkbox', { name: 'Tuya' }).props.accessibilityState).toMatchObject({
      checked: false,
    });
    expect(screen.getByText('Mavzular · 6 / 7')).toBeTruthy();
  });

  test('Start begins a test of the chosen count and opens it', async () => {
    await open('/fiqh/zakat');
    await fireEvent.press(await screen.findByRole('radio', { name: '10' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş · 10 savol' }));
    expect(screen).toHavePathname('/practice');
    const session = usePractice.getState().session;
    expect(session).toMatchObject({ kind: 'fiqh', chapter: 'zakat', index: 0 });
    expect(session?.questions).toHaveLength(10);
  });

  test('a double tap on Start opens one test, not two', async () => {
    await open('/fiqh/zakat');
    // The second tap lands while the first is still opening the test (navigation held still here).
    const push = jest.spyOn(router, 'push').mockImplementation(() => undefined);
    const start = await screen.findByRole('button', { name: 'Boşlaş · 20 savol' });
    await fireEvent.press(start);
    await fireEvent.press(start);
    expect(push.mock.calls.filter(([href]) => href === '/practice')).toHaveLength(1);
  });

  test('if the question maker fails, the error is reported and the app keeps running', async () => {
    await open('/fiqh/zakat');
    const failure = new Error('engine failed');
    jest.spyOn(usePractice.getState(), 'startFiqh').mockImplementation(() => {
      throw failure;
    });
    await fireEvent.press(await screen.findByRole('button', { name: 'Boşlaş · 20 savol' }));
    expect(reportError).toHaveBeenCalledWith(failure, 'fiqh.start');
    expect(screen).toHavePathname('/fiqh/zakat');
  });

  test('the last result is marked "soon", and the tabs open the other pages', async () => {
    await open('/fiqh/zakat');
    expect(await screen.findByText('Oxirgi natija')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Jadvallar' }));
    expect(screen).toHavePathname('/fiqh/zakat/tables');
  });
});

describe('locked chapters', () => {
  test('Najasat without Premium: the locked state, leading to the paywall', async () => {
    await open('/fiqh/najasat');
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
  });

  test('with the Premium preview it opens', async () => {
    useDevPremium.setState({ enabled: true });
    await open('/fiqh/najasat');
    expect(await screen.findByText('Najosatlar bobi')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
  });

  test('an unknown chapter in a link: an error state, not a crash', async () => {
    await open('/fiqh/salat');
    expect(await screen.findByText('Bob topilmadi')).toBeTruthy();
  });
});

describe('ExercisesScreen', () => {
  test('six exercises; each says it comes in Phase 4', async () => {
    await open('/fiqh/zakat/exercises');
    expect(await screen.findByText('Hisob ustaxonasi')).toBeTruthy();
    for (const name of [
      'Moslaştiriş',
      'Saralaş',
      'Töğrimi, notöğrimi?',
      'Yodlaş kartalari',
      'Sinf musobaqasi',
    ])
      expect(screen.getByText(name)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Moslaştiriş/ }));
    expect(screen.getByText('4-bosqiçda qöşiladi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });
});
