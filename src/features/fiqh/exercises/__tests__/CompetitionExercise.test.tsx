import { fireEvent, screen, within } from '@testing-library/react-native';

import { fiqhPracticeQuestions } from '@/features/practice/fiqhSession';
import type { PracticeQuestion } from '@/features/practice/practice';
import { isolate } from '@/lib/bidi';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { testCategories } from '../../questions';
import { createRng } from '../../rng';
import { CompetitionExercise } from '../CompetitionExercise';

const SEED = Math.floor(0.5 * 2 ** 32);
const questionsFor = (count: number): PracticeQuestion[] =>
  fiqhPracticeQuestions(
    'zakat',
    testCategories('zakat', 'uz').map((c) => c.key),
    'uz',
    count,
    createRng(SEED),
  );
const LETTERS = ['A', 'B', 'C', 'D'];
const option = (question: PracticeQuestion, right: boolean) => {
  const i = right ? question.answer : (question.answer + 1) % 4;
  return screen.getByRole('button', { name: new RegExp(`^${LETTERS[i]}: `) });
};

// Both setup rows have a "3" (teams 2 / 3 / 4, questions 3 / 5 / 8 / 10): the teams row comes first.
const teams = (n: number) => screen.getAllByRole('radio', { name: String(n) })[0]!;
const perTeam = (n: number) => screen.getAllByRole('radio', { name: String(n) }).at(-1)!;

beforeEach(() => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
});

describe('Class competition (Q13)', () => {
  test('setup: teams, questions per team, topics; Start needs a topic', async () => {
    await renderWithProviders(<CompetitionExercise chapter="zakat" />);
    expect(screen.getByText(/Bitta qurilma, savollar navbat bilan/)).toBeTruthy();
    expect(screen.getByText('Jami: 10 ta savol')).toBeTruthy();
    await fireEvent.press(teams(3));
    expect(screen.getByText('Jami: 15 ta savol')).toBeTruthy();
    await fireEvent.press(perTeam(8));
    expect(screen.getByText('Jami: 24 ta savol')).toBeTruthy();
    await fireEvent.press(perTeam(5));
    await fireEvent.press(screen.getByRole('button', { name: 'Hammasini olib taşlaş' }));
    expect(screen.getByRole('button', { name: 'Kamida bitta mavzu tanlang' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Tuya' }));
    expect(screen.getByRole('button', { name: 'Musobaqani boşlaş' })).toBeEnabled();
    expectEveryPressableLabelled(screen);
  });

  test('the total is the questions the game will really have (Najasat "Other" makes 14 → 12 for 4 teams)', async () => {
    await renderWithProviders(<CompetitionExercise chapter="najasat" />);
    await fireEvent.press(teams(4));
    await fireEvent.press(perTeam(10));
    await fireEvent.press(screen.getByRole('button', { name: 'Hammasini olib taşlaş' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Boşqa hukmlar' }));
    expect(screen.getByText('Jami: 12 ta savol')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Musobaqani boşlaş' }));
    expect(screen.getByText(`Savol ${isolate('1 / 12')}`)).toBeTruthy();
  });

  test('3 teams × 5: turns pass from team to team; a right answer scores for that team only', async () => {
    const questions = questionsFor(15);
    await renderWithProviders(<CompetitionExercise chapter="zakat" />);
    await fireEvent.press(teams(3));
    await fireEvent.press(screen.getByRole('button', { name: 'Musobaqani boşlaş' }));
    expect(screen.getByText(`Savol ${isolate('1 / 15')}`)).toBeTruthy();
    expect(screen.getByText('Navbat: 1-jamoa')).toBeTruthy();
    await fireEvent.press(option(questions[0]!, true));
    expect(screen.getByText('Töğri! 1-jamoaga +1 ball.')).toBeTruthy();
    expect(screen.getByTestId('team-0').props.accessibilityLabel).toBe('1-jamoa: 1 ball, navbat');
    await fireEvent.press(screen.getByRole('button', { name: '2-jamoaga ötiş' }));
    expect(screen.getByText('Navbat: 2-jamoa')).toBeTruthy();
    expect(screen.getByTestId('team-1').props.accessibilityLabel).toBe('2-jamoa: 0 ball, navbat');
    await fireEvent.press(option(questions[1]!, false));
    expect(screen.getByText(/^Xato\. Töğri javob:/)).toBeTruthy();
    expect(screen.getByTestId('team-1').props.accessibilityLabel).toBe('2-jamoa: 0 ball, navbat');
    await fireEvent.press(screen.getByRole('button', { name: '3-jamoaga ötiş' }));
    await fireEvent.press(option(questions[2]!, true));
    await fireEvent.press(screen.getByRole('button', { name: '1-jamoaga ötiş' }));
    expect(screen.getByText('Navbat: 1-jamoa')).toBeTruthy();
  });

  test('a tie is reported as a tie; Play again goes back to the setup', async () => {
    const questions = questionsFor(6);
    await renderWithProviders(<CompetitionExercise chapter="zakat" />);
    await fireEvent.press(perTeam(3));
    await fireEvent.press(screen.getByRole('button', { name: 'Musobaqani boşlaş' }));
    for (let i = 0; i < 6; i++) {
      // Both teams get every question right: 3–3.
      await fireEvent.press(option(questions[i]!, true));
      const next = i === 5 ? 'Natijani köriş' : `${((i + 1) % 2) + 1}-jamoaga ötiş`;
      await fireEvent.press(screen.getByRole('button', { name: next }));
    }
    expect(screen.getByText('🏆 Musobaqa tugadi')).toBeTruthy();
    expect(screen.getByText('Durang')).toBeTruthy();
    expect(within(screen.getByTestId('team-0')).getByText('3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Qayta öynaş' }));
    expect(screen.getByRole('button', { name: 'Musobaqani boşlaş' })).toBeTruthy();
  });

  test('Finish ends early and names the winner', async () => {
    const questions = questionsFor(10);
    await renderWithProviders(<CompetitionExercise chapter="zakat" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Musobaqani boşlaş' }));
    await fireEvent.press(option(questions[0]!, true));
    await fireEvent.press(screen.getByRole('button', { name: 'Yakunlaş' }));
    expect(screen.getByText('Ğolib: 1-jamoa')).toBeTruthy();
  });

  test('Arabic: the scoreboard reads right to left, team 1 first', async () => {
    await renderWithProviders(<CompetitionExercise chapter="zakat" />, { language: 'ar' });
    await fireEvent.press(screen.getByRole('button', { name: 'ابدأ المسابقة' }));
    const board = screen.getByTestId('scoreboard');
    expect(within(board).getByTestId('team-0').props.accessibilityLabel).toMatch(/^الفريق 1/);
    expect(screen.getByText('الدور: الفريق 1')).toBeTruthy();
  });
});
