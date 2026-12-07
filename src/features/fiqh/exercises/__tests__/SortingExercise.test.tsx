import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { exerciseResults } from '@/db/stats';
import { isolate } from '@/lib/bidi';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';
import { memoryUserDb } from '@/test-utils/userDb';

import type { SortingSet } from '../sorting';
import { SortingExercise } from '../SortingExercise';

const sets: SortingSet[] = [
  {
    name: '🧪 Ğalizami, xafifami?',
    bins: ['Ğaliza', 'Xafifa'],
    items: [
      { id: 's1', text: 'Odam siydigi', bin: 0 },
      { id: 's2', text: 'Qöy siydigi', bin: 1 },
      { id: 's3', text: 'It axlati', bin: 0 },
    ],
  },
  {
    name: '⏳ Qazo, kafforat, fidya',
    bins: ['Qazo', 'Kafforat', 'Fidya'],
    items: [
      { id: 't1', text: 'Qasddan yeyiş', bin: 1 },
      { id: 't2', text: 'Keksa', bin: 2 },
    ],
  },
];
const card = () => screen.getByTestId('sort-card');
const currentId = (set: SortingSet) =>
  set.items.find((item) => item.text === card().props.children)!;

describe('Sorting (Q10)', () => {
  test('one card, one button per group, the counts', async () => {
    await renderWithProviders(<SortingExercise chapter="najasat" sets={sets} />);
    expect(screen.getByText('Bu qaysi guruhga kiradi?')).toBeTruthy();
    expect(screen.getByText('✓ 0 · ✗ 0 · Qoldi: 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ğaliza' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xafifa' })).toBeTruthy();
    expect(sets[0]!.items.map((i) => i.text)).toContain(card().props.children);
    expectEveryPressableLabelled(screen);
  });

  test('a wrong group logs ✗ with the right one; Left counts down', async () => {
    await renderWithProviders(<SortingExercise chapter="najasat" sets={sets} />);
    const first = currentId(sets[0]!);
    const wrong = sets[0]!.bins[first.bin === 0 ? 1 : 0]!;
    await fireEvent.press(screen.getByRole('button', { name: wrong }));
    expect(screen.getByText('✓ 0 · ✗ 1 · Qoldi: 2')).toBeTruthy();
    expect(
      screen.getByLabelText(`${first.text}, xato, töğrisi: ${sets[0]!.bins[first.bin]}`),
    ).toBeTruthy();
    const second = currentId(sets[0]!);
    await fireEvent.press(screen.getByRole('button', { name: sets[0]!.bins[second.bin]! }));
    expect(screen.getByText('✓ 1 · ✗ 1 · Qoldi: 1')).toBeTruthy();
    expect(screen.getByLabelText(`${second.text}, töğri`)).toBeTruthy();
  });

  test('the last card → the result; Again restarts; a three-group set has three buttons', async () => {
    await renderWithProviders(<SortingExercise chapter="najasat" sets={sets} />);
    for (let i = 0; i < 3; i++) {
      const item = currentId(sets[0]!);
      await fireEvent.press(screen.getByRole('button', { name: sets[0]!.bins[item.bin]! }));
    }
    expect(screen.getByText('Tugadi!')).toBeTruthy();
    expect(screen.getByText(`${isolate('3 / 3')} töğri · 100%`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Qaytadan boşlaş' }));
    expect(screen.getByText('✓ 0 · ✗ 0 · Qoldi: 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: '⏳ Qazo, kafforat, fidya' }));
    for (const bin of sets[1]!.bins) expect(screen.getByRole('button', { name: bin })).toBeTruthy();
  });

  test('leaving saves the last finished set’s percent', async () => {
    const userDb = await memoryUserDb();
    const view = await renderWithProviders(<SortingExercise chapter="najasat" sets={sets} />, {
      userDb,
    });
    const first = currentId(sets[0]!);
    await fireEvent.press(
      screen.getByRole('button', { name: sets[0]!.bins[first.bin === 0 ? 1 : 0]! }),
    );
    for (let i = 0; i < 2; i++) {
      const item = currentId(sets[0]!);
      await fireEvent.press(screen.getByRole('button', { name: sets[0]!.bins[item.bin]! }));
    }
    await view.unmount();
    await waitFor(async () =>
      expect((await exerciseResults(userDb, 'najasat')).get('sorting')).toEqual({
        best: 67,
        last: 67,
      }),
    );
  });
});
