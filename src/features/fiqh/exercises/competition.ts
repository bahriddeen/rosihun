import type { Lang } from '@/content/schema/common';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { fiqhPracticeQuestions } from '@/features/practice/fiqhSession';
import type { PracticeQuestion } from '@/features/practice/practice';

export const TEAM_COUNTS = [2, 3, 4] as const;
export const PER_TEAM = [3, 5, 8, 10] as const;

/**
 * The game's questions: `teams × perTeam` from the chosen topics. Topics with only fixed questions can
 * give fewer; the list is then cut to a multiple of `teams`, so every team gets as many turns.
 */
export function buildCompetition(
  chapter: FiqhChapter,
  keys: readonly string[],
  lang: Lang,
  teams: number,
  perTeam: number,
  rng: () => number,
): PracticeQuestion[] {
  const questions = fiqhPracticeQuestions(chapter, keys, lang, teams * perTeam, rng);
  return questions.slice(0, questions.length - (questions.length % teams));
}

/** One device, teams in turn (the client's "Sınıf İçi Yarış"): the team on turn = index % teams. */
export type Competition = {
  teams: number;
  questions: PracticeQuestion[];
  index: number;
  points: number[];
  /** The option the team on turn chose; null before it answers. */
  answered: number | null;
};

export function startCompetition(questions: PracticeQuestion[], teams: number): Competition {
  return { teams, questions, index: 0, points: Array<number>(teams).fill(0), answered: null };
}

export function currentTeam(state: Competition): number {
  return state.index % state.teams;
}

export function answerCompetition(state: Competition, option: number): Competition {
  const question = state.questions[state.index];
  if (!question || state.answered !== null) return state;
  const team = currentTeam(state);
  const points =
    option === question.answer
      ? state.points.map((p, i) => (i === team ? p + 1 : p))
      : state.points;
  return { ...state, points, answered: option };
}

export function nextTurn(state: Competition): Competition {
  return { ...state, index: state.index + 1, answered: null };
}

export function isOver(state: Competition): boolean {
  return state.index >= state.questions.length;
}

/** The teams with the top score: one is the winner; more is a tie. */
export function winners(points: readonly number[]): number[] {
  const top = Math.max(...points);
  return points.flatMap((p, i) => (p === top ? [i] : []));
}
