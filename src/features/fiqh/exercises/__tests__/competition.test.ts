import type { PracticeQuestion } from '@/features/practice/practice';

import { createRng } from '../../rng';
import { testCategories } from '../../questions';
import {
  answerCompetition,
  buildCompetition,
  currentTeam,
  isOver,
  nextTurn,
  startCompetition,
  winners,
} from '../competition';

const q = (n: number): PracticeQuestion => ({
  id: `q${n}`,
  source: 'fiqh',
  topic: { id: 'deve', label: 'Tuya', icon: '🐪' },
  text: [{ text: `Savol ${n}` }],
  options: [[{ text: 'A' }], [{ text: 'B' }], [{ text: 'C' }], [{ text: 'D' }]],
  answer: 1,
  explanation: null,
  passage: null,
  commentary: null,
});
const six = Array.from({ length: 6 }, (_, i) => q(i + 1));

describe('competition', () => {
  test('3 teams × 5 questions → 15 questions', () => {
    const keys = testCategories('zakat', 'uz').map((c) => c.key);
    expect(buildCompetition('zakat', keys, 'uz', 3, 5, createRng(1))).toHaveLength(15);
  });

  test('only fixed-question topics: as many as there are, the same number for every team', () => {
    const questions = buildCompetition('zakat', ['kimler'], 'uz', 4, 10, createRng(1));
    expect(questions).toHaveLength(20);
  });

  test('turns go team 1, 2, 3, 1…', () => {
    let state = startCompetition(six, 3);
    const turns: number[] = [];
    for (let i = 0; i < 4; i++) {
      turns.push(currentTeam(state));
      state = nextTurn(answerCompetition(state, 0));
    }
    expect(turns).toEqual([0, 1, 2, 0]);
  });

  test('a right answer scores for the team whose turn it is, once', () => {
    let state = startCompetition(six, 3);
    state = nextTurn(answerCompetition(state, 0));
    state = answerCompetition(state, 1);
    state = answerCompetition(state, 1);
    expect(state.points).toEqual([0, 1, 0]);
    expect(state.answered).toBe(1);
  });

  test('after the last question the game is over', () => {
    let state = startCompetition(six.slice(0, 2), 2);
    state = nextTurn(answerCompetition(state, 1));
    expect(isOver(state)).toBe(false);
    state = nextTurn(answerCompetition(state, 1));
    expect(isOver(state)).toBe(true);
  });

  test('the winner, or a tie when the top score is shared', () => {
    expect(winners([3, 5, 2])).toEqual([1]);
    expect(winners([4, 2, 4])).toEqual([0, 2]);
    expect(winners([0, 0])).toEqual([0, 1]);
  });
});
