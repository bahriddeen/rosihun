import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { exerciseResults } from '@/db/stats';
import { isolate } from '@/lib/bidi';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { ExerciseScreen } from '../ExerciseScreen';
import type { MatchingSet } from '../matching';
import { MatchingExercise } from '../MatchingExercise';

const sets: MatchingSet[] = [
  {
    name: '📖 Atamalar',
    pairs: [
      { id: 'p1', left: 'Ğaliza', right: 'Oğir najosat' },
      { id: 'p2', left: 'Xafifa', right: 'Yengil najosat' },
      { id: 'p3', left: 'Dirham', right: 'Afv qilinadigan miqdor' },
    ],
  },
  {
    name: '🐾 Hayvon ↔ hukm',
    pairs: [
      { id: 'q1', left: 'It', right: 'Sarqiti najas' },
      { id: 'q2', left: 'Muşuk', right: 'Sarqiti makruh' },
    ],
  },
];
const left = (name: string) =>
  within(screen.getByTestId('match-left')).getByRole('button', { name });
const right = (name: string) =>
  within(screen.getByTestId('match-right')).getByRole('button', { name });
const progress = (done: number, total: number, mistakes: number) =>
  `✓ ${isolate(`${done} / ${total}`)} mos keldi · ✗ ${mistakes} xato`;

describe('Matching (Q9)', () => {
  test('two columns, the set chips and the progress line', async () => {
    await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />);
    expect(
      screen.getByText('Avval çapdan atamani, keyin öngdan uning ma’nosini tanlang.'),
    ).toBeTruthy();
    expect(screen.getByText(progress(0, 3, 0))).toBeTruthy();
    for (const pair of sets[0]!.pairs) {
      expect(left(pair.left)).toBeTruthy();
      expect(right(pair.right)).toBeTruthy();
    }
    expect(
      screen.getByRole('radio', { name: '📖 Atamalar' }).props.accessibilityState,
    ).toMatchObject({
      checked: true,
    });
    expectEveryPressableLabelled(screen);
  });

  test('a wrong partner is a mistake; the right one locks the pair', async () => {
    await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />);
    await fireEvent.press(left('Ğaliza'));
    expect(left('Ğaliza').props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(right('Yengil najosat'));
    expect(screen.getByText(progress(0, 3, 1))).toBeTruthy();
    await fireEvent.press(right('Oğir najosat'));
    expect(screen.getByText(progress(1, 3, 1))).toBeTruthy();
    expect(left('Ğaliza, mos keldi')).toBeDisabled();
    expect(right('Oğir najosat, mos keldi')).toBeDisabled();
  });

  test('all matched with a mistake → "All matched"; Reshuffle starts over', async () => {
    await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />);
    await fireEvent.press(left('Ğaliza'));
    await fireEvent.press(right('Yengil najosat'));
    for (const pair of sets[0]!.pairs) {
      await fireEvent.press(left(pair.left));
      await fireEvent.press(right(pair.right));
    }
    expect(screen.getByText('🎉 Hammasi mos keldi!')).toBeTruthy();
    expect(screen.queryByText('Xatosiz!')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Aralaştirib qayta' }));
    expect(screen.getByText(progress(0, 3, 0))).toBeTruthy();
  });

  test('a set without mistakes is flawless; another set is a chip away', async () => {
    await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />);
    await fireEvent.press(screen.getByRole('radio', { name: '🐾 Hayvon ↔ hukm' }));
    for (const pair of sets[1]!.pairs) {
      await fireEvent.press(left(pair.left));
      await fireEvent.press(right(pair.right));
    }
    expect(screen.getByText('Xatosiz!')).toBeTruthy();
  });

  test('leaving saves the sets finished without a mistake', async () => {
    const userDb = await memoryUserDb();
    const view = await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />, {
      userDb,
    });
    for (const pair of sets[0]!.pairs) {
      await fireEvent.press(left(pair.left));
      await fireEvent.press(right(pair.right));
    }
    await view.unmount();
    await waitFor(async () =>
      expect((await exerciseResults(userDb, 'najasat')).get('matching')).toEqual({
        best: 1,
        last: 1,
      }),
    );
  });

  test('Arabic: the columns follow the reading direction', async () => {
    await renderWithProviders(<MatchingExercise chapter="najasat" sets={sets} />, {
      language: 'ar',
    });
    expect(
      screen.getByText('اختر أولًا عنصرًا من العمود الأول، ثم ما يطابقه من الثاني.'),
    ).toBeTruthy();
    // The first column comes first in the row, which right-to-left layout puts on the right.
    const row = screen.getByTestId('match-columns');
    expect(
      row.props.children.map((child: { props: { testID: string } }) => child.props.testID),
    ).toEqual(['match-left', 'match-right']);
  });
});

describe('Matching in the exercise screen', () => {
  const db = fixtureContentDb();
  afterAll(() => db.close());
  beforeEach(() => clearContentQueryCache());

  test('a chapter without matching pairs shows the empty state', async () => {
    await renderRoutes(
      { 'fiqh/[chapter]/exercise/[kind]': ExerciseScreen },
      { db, initialUrl: '/fiqh/zakat/exercise/matching' },
    );
    expect(await screen.findByText('Bu maşq uçun hali material yöq')).toBeTruthy();
  });
});
