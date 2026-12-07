import type { Lang } from '@/content/schema/common';
import type { AnswerRecord } from '@/db/attempts';
import type { PassageLink, Question, Topic } from '@/content/schema/tests';
import type { RichText } from '@/features/fiqh/richText';

/**
 * A test in practice or exam mode. Quduri questions and generated fiqh questions become the same
 * `PracticeQuestion`, so the same screens ask them and one result scores them.
 */

export type PracticeTopic = { id: string; label: string; icon: string | null };

/** An Arabic excerpt (the Quduri passage or the al-Jawhara commentary) and where it is in the book. */
export type PracticeExcerpt = { text: string; link: PassageLink | null };

export type PracticeQuestion = {
  id: string;
  source: 'quduri' | 'fiqh';
  topic: PracticeTopic;
  text: RichText;
  options: RichText[];
  /** Index of the right option in `options` (after shuffling). */
  answer: number;
  explanation: RichText | null;
  passage: PracticeExcerpt | null;
  commentary: PracticeExcerpt | null;
};

/** A shuffled copy (Fisher–Yates) using `rng`, so the same seed gives the same order. */
export function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = a;
  }
  return copy;
}

/** Shuffles the options and says where the right one (`right`) ended up. */
export function shuffleOptions<T>(
  options: readonly T[],
  right: number,
  rng: () => number,
): { options: T[]; answer: number } {
  const order = shuffled(
    options.map((_, i) => i),
    rng,
  );
  return {
    options: order.map((i) => options[i] as T),
    answer: order.indexOf(right),
  };
}

/**
 * `count` questions picked at random from `pool`, without repeats (the whole pool when it is smaller).
 * Options are shuffled unless the question says not to ("all of the above").
 */
export function quduriPracticeQuestions(
  pool: readonly Question[],
  topics: readonly Topic[],
  lang: Lang,
  count: number,
  rng: () => number,
): PracticeQuestion[] {
  const titles = new Map(topics.map((topic) => [topic.id, topic.titles[lang]]));
  return shuffled(pool, rng)
    .slice(0, Math.max(0, count))
    .map((question) => {
      const texts = question.options[lang].map((text): RichText => [{ text }]);
      const { options, answer } = question.shuffle
        ? shuffleOptions(texts, question.answer, rng)
        : { options: texts, answer: question.answer };
      return {
        id: question.id,
        source: 'quduri',
        topic: {
          id: question.topicId,
          label: titles.get(question.topicId) ?? question.topicId,
          icon: null,
        },
        text: [{ text: question.text[lang] }],
        options,
        answer,
        explanation: null,
        passage: question.passage,
        commentary: question.commentary,
      };
    });
}

export type TopicScore = PracticeTopic & {
  correct: number;
  total: number;
  percent: number;
  /** Under 70 % (PLAN §6 "Scoring and results"): the result offers "Review". */
  weak: boolean;
};

export type PracticeScore = {
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  percent: number;
  byTopic: TopicScore[];
};

const WEAK_BELOW = 70;
const percentOf = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 100);

/** The score of a practice test. `answers[i]` is the chosen option, or null (skipped / not reached). */
export function scorePractice(
  questions: readonly PracticeQuestion[],
  answers: readonly (number | null | undefined)[],
): PracticeScore {
  let correct = 0;
  let wrong = 0;
  const topics = new Map<string, { topic: PracticeTopic; correct: number; total: number }>();
  questions.forEach((question, i) => {
    const chosen = answers[i] ?? null;
    const right = chosen === question.answer;
    if (right) correct++;
    else if (chosen !== null) wrong++;
    const entry = topics.get(question.topic.id) ?? { topic: question.topic, correct: 0, total: 0 };
    entry.total++;
    if (right) entry.correct++;
    topics.set(question.topic.id, entry);
  });
  const total = questions.length;
  return {
    correct,
    wrong,
    skipped: total - correct - wrong,
    total,
    percent: percentOf(correct, total),
    byTopic: [...topics.values()].map(({ topic, correct: c, total: t }) => {
      const percent = percentOf(c, t);
      return { ...topic, correct: c, total: t, percent, weak: percent < WEAK_BELOW };
    }),
  };
}

/** What each question's answer was, for saving a finished test (null = skipped / not reached). */
export function answerRecords(
  questions: readonly PracticeQuestion[],
  answers: readonly (number | null | undefined)[],
): AnswerRecord[] {
  return questions.map((question, i) => {
    const chosen = answers[i] ?? null;
    return {
      questionId: question.id,
      topicId: question.topic.id,
      source: question.source,
      outcome: chosen === null ? 'skipped' : chosen === question.answer ? 'correct' : 'wrong',
    };
  });
}

/** Time taken, as on a clock: "9:24", or "1:02:03" past an hour. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
