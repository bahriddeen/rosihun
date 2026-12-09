import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { FiqhTrueFalse } from '@/content/schema/fiqh';
import { exerciseResults } from '@/db/stats';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';
import { memoryUserDb } from '@/test-utils/userDb';
import { colorsFor } from '@/theme/tokens';

import zakatBank from '../../../../../content/fiqh/zakat/truefalse.json';
import { plainText } from '../../richText';
import { createRng } from '../../rng';
import { type TrueFalseItem, trueFalseItem } from '../trueFalse';
import { TrueFalseExercise } from '../TrueFalseExercise';

const bank: FiqhTrueFalse[] = zakatBank;
// Math.random is held still, so the round's items are the ones this seed gives, in this order.
const SEED = Math.floor(0.5 * 2 ** 32);
const itemsInOrder = (count: number): TrueFalseItem[] => {
  const rng = createRng(SEED);
  return Array.from({ length: count }, () => trueFalseItem('zakat', 'uz', rng, bank));
};
const answer = (right: boolean, item: TrueFalseItem) =>
  fireEvent.press(
    screen.getByRole('button', { name: item.isTrue === right ? 'Töğri' : 'Notöğri' }),
  );

beforeEach(() => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
});
afterEach(() => jest.useRealTimers());

describe('True or false (Q11)', () => {
  test('the start page, then the round: time, score, streak, the question and the proposed answer', async () => {
    const [first] = itemsInOrder(1);
    await renderWithProviders(<TrueFalseExercise chapter="zakat" bank={bank} />);
    expect(screen.getByText(/60 soniyada iloji boriça köp toping/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    expect(screen.getByText('60 soniya')).toBeTruthy();
    expect(screen.getByText(plainText(first!.question))).toBeTruthy();
    expect(screen.getByText('Taklif qilingan javob')).toBeTruthy();
    expect(screen.getByText(plainText(first!.proposed))).toBeTruthy();
    expect(screen.getByText('Xato javob uçun 3 soniya jarima')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('True is green and False red, as in Q-TF.dc.html', async () => {
    await renderWithProviders(<TrueFalseExercise chapter="zakat" bank={bank} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    const look = (name: string) =>
      StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
    const colors = colorsFor('light');
    expect(look('Töğri')).toMatchObject({
      backgroundColor: colors.correctBg,
      borderColor: colors.correctLine,
    });
    expect(look('Notöğri')).toMatchObject({
      backgroundColor: colors.wrongBg,
      borderColor: colors.wrongLine,
    });
  });

  test('right: +1 and the streak; wrong: the streak resets and 3 seconds go', async () => {
    jest.useFakeTimers({ now: 5_000_000 });
    const items = itemsInOrder(3);
    await renderWithProviders(<TrueFalseExercise chapter="zakat" bank={bank} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    await answer(true, items[0]!);
    expect(screen.getByText('Töğri! +1 ball.')).toBeTruthy();
    expect(screen.getByLabelText('Ball: 1')).toBeTruthy();
    expect(screen.getByLabelText('Seriya: 1')).toBeTruthy();
    await answer(false, items[1]!);
    expect(screen.getByText('Xato, −3 soniya.')).toBeTruthy();
    expect(screen.getByLabelText('Seriya: 0')).toBeTruthy();
    expect(screen.getByLabelText('Eng uzun: 1')).toBeTruthy();
    expect(screen.getByText('57 soniya')).toBeTruthy();
    expect(screen.getByText(plainText(items[2]!.question))).toBeTruthy();
  });

  test('at 0 s: the score, the best streak, Play again and the missed items with the right answer', async () => {
    jest.useFakeTimers({ now: 5_000_000 });
    const items = itemsInOrder(2);
    await renderWithProviders(<TrueFalseExercise chapter="zakat" bank={bank} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    await answer(false, items[0]!);
    await act(async () => jest.advanceTimersByTime(58_000));
    expect(screen.getByText('⏰ Vaqt tugadi')).toBeTruthy();
    expect(screen.getByLabelText('Ball: 0')).toBeTruthy();
    expect(screen.getByText('Ötkazib yuborilganlar')).toBeTruthy();
    expect(screen.getAllByText(plainText(items[0]!.question)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(plainText(items[0]!.right)).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Qayta öynaş' }));
    expect(screen.getByText('60 soniya')).toBeTruthy();
  });

  test('leaving saves the best round score of the sitting', async () => {
    jest.useFakeTimers({ now: 5_000_000 });
    const userDb = await memoryUserDb();
    const items = itemsInOrder(3);
    const view = await renderWithProviders(<TrueFalseExercise chapter="zakat" bank={bank} />, {
      userDb,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    await answer(true, items[0]!);
    await answer(true, items[1]!);
    await act(async () => jest.advanceTimersByTime(61_000));
    expect(screen.getByText('⏰ Vaqt tugadi')).toBeTruthy();
    jest.useRealTimers();
    await view.unmount();
    await waitFor(async () =>
      expect((await exerciseResults(userDb, 'zakat')).get('truefalse')).toEqual({
        best: 2,
        last: 2,
      }),
    );
  });

  test('Fasting plays without a written list', async () => {
    await renderWithProviders(<TrueFalseExercise chapter="fasting" bank={[]} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş' }));
    expect(screen.getByText('Taklif qilingan javob')).toBeTruthy();
  });
});
