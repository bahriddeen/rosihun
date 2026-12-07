import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { exerciseResults } from '@/db/stats';
import { isolate } from '@/lib/bidi';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { ExercisesScreen } from '../../ExercisesScreen';
import { rulingsSets } from '../../questions';
import { ExerciseScreen } from '../ExerciseScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  paywall: () => null,
  'fiqh/[chapter]/index': () => null,
  'fiqh/[chapter]/exercises': ExercisesScreen,
  'fiqh/[chapter]/tables': () => null,
  'fiqh/[chapter]/exercise/[kind]': ExerciseScreen,
};
const sets = rulingsSets('uz');
const first = sets[0]!.items[0]!;
const imam = (i: number) => within(screen.getByTestId(`imam-${i}`));

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: true });
});

describe('Rulings table (Q8)', () => {
  test('the first issue with one row of rulings per imam', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    expect(await screen.findByText(first.word)).toBeTruthy();
    expect(screen.getByText('Har bir imom uçun töğri hukmni tanlang.')).toBeTruthy();
    expect(screen.getByText('1-masala')).toBeTruthy();
    first.groups.forEach((group, i) => {
      expect(imam(i).getByText(group.imam)).toBeTruthy();
      expect(imam(i).getAllByRole('radio')).toHaveLength(group.options.length);
    });
    expect(screen.getByText(`${isolate(`0 / ${first.groups.length}`)} belgilandi`)).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('a wrong pick is marked and the right ruling shown; a right pick says so', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    await screen.findByText(first.word);
    const g0 = first.groups[0]!;
    const wrong = g0.options.findIndex((_, i) => i !== g0.answer);
    await fireEvent.press(imam(0).getByRole('radio', { name: g0.options[wrong] }));
    expect(imam(0).getByText('Xato')).toBeTruthy();
    expect(
      imam(0).getByRole('radio', { name: `${g0.options[wrong]}, sizning javobingiz, xato` }),
    ).toBeTruthy();
    expect(
      imam(0).getByRole('radio', { name: `${g0.options[g0.answer]}, töğri javob` }),
    ).toBeTruthy();
    // The row is decided: another tap changes nothing.
    await fireEvent.press(
      imam(0).getByRole('radio', { name: `${g0.options[g0.answer]}, töğri javob` }),
    );
    expect(imam(0).getByText('Xato')).toBeTruthy();
    const g1 = first.groups[1]!;
    await fireEvent.press(imam(1).getByRole('radio', { name: g1.options[g1.answer] }));
    expect(imam(1).getByText('Töğri')).toBeTruthy();
    expect(screen.getByText(`${isolate(`2 / ${first.groups.length}`)} belgilandi`)).toBeTruthy();
    expect(screen.getByText(`Töğri hukmlar: ${isolate('1 / 2')}`)).toBeTruthy();
  });

  test('"Show basis" reveals every imam’s ruling and its basis', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    await screen.findByText(first.word);
    expect(screen.queryByText(first.why)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Asosni körsatiş' }));
    expect(screen.getByText(first.why)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Asosni yaşiriş' }));
    expect(screen.queryByText(first.why)).toBeNull();
  });

  test('Next issue, and the set chips switch between blood, animals and the rest', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    await screen.findByText(first.word);
    await fireEvent.press(screen.getByRole('button', { name: 'Keyingi masala' }));
    expect(screen.getByText(sets[0]!.items[1]!.word)).toBeTruthy();
    expect(screen.getByText('2-masala')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: sets[1]!.name }));
    expect(screen.getByText(sets[1]!.items[0]!.word)).toBeTruthy();
    expect(screen.getByText('1-masala')).toBeTruthy();
  });

  test('the last issue offers a restart of the set', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    await screen.findByText(first.word);
    await fireEvent.press(screen.getByRole('radio', { name: sets[2]!.name }));
    for (let i = 1; i < sets[2]!.items.length; i++)
      await fireEvent.press(screen.getByRole('button', { name: 'Keyingi masala' }));
    expect(screen.getByText(sets[2]!.items.at(-1)!.word)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Qaytadan boşlaş' }));
    expect(screen.getByText(sets[2]!.items[0]!.word)).toBeTruthy();
  });

  test('leaving saves the rulings got right', async () => {
    const userDb = await memoryUserDb();
    await renderRoutes(routes, { db, userDb, initialUrl: '/fiqh/najasat/exercises' });
    await fireEvent.press(await screen.findByRole('button', { name: /Hukmlar jadvali/ }));
    await screen.findByText(first.word);
    for (let i = 0; i < first.groups.length; i++) {
      const group = first.groups[i]!;
      await fireEvent.press(imam(i).getByRole('radio', { name: group.options[group.answer] }));
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Orqaga' }));
    await waitFor(() => expect(screen).toHavePathname('/fiqh/najasat/exercises'));
    expect((await exerciseResults(userDb, 'najasat')).get('rulings')).toEqual({
      best: first.groups.length,
      last: first.groups.length,
    });
  });
});
