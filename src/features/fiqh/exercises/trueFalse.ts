import type { Lang } from '@/content/schema/common';
import type { FiqhChapter, FiqhTrueFalse } from '@/content/schema/fiqh';

import {
  fixedQuestions,
  type GeneratedQuestion,
  generateQuestion,
  questionCategories,
  testCategories,
} from '../questions';
import type { RichText } from '../richText';

/** One "Is the proposed answer right?" item (Q-TF.dc.html). */
export type TrueFalseItem = {
  id: string;
  topic: string;
  icon: string;
  question: RichText;
  proposed: RichText;
  isTrue: boolean;
  /** The right answer, shown in the missed list. */
  right: RichText;
  explanation: RichText;
};

export const ROUND_MS = 60_000;
export const PENALTY_MS = 3_000;
/** The share of items taken from the written true / false list, where a chapter has one. */
const BANK_SHARE = 1 / 3;
/** The share of generated (not fixed) questions in a topic that has both. */
const GENERATED_SHARE = 0.6;

const plain = (text: string): RichText => [{ text }];
const pick = <T>(items: readonly T[], rng: () => number): T | undefined =>
  items[Math.floor(rng() * items.length)];

/**
 * The client's `tfItem`: a question of a random topic (generated or fixed), with a coin flip between
 * its right option and one of the wrong ones. Where the chapter has a written true / false list
 * (`bank`: Zakat, Najasat), one item in three comes from it.
 */
export function trueFalseItem(
  chapter: FiqhChapter,
  lang: Lang,
  rng: () => number,
  bank: readonly FiqhTrueFalse[],
): TrueFalseItem {
  const written = bank.length > 0 && rng() < BANK_SHARE ? pick(bank, rng) : undefined;
  if (written)
    return {
      id: written.id,
      topic: written.topic[lang],
      icon: '',
      question: plain(written.question[lang]),
      proposed: plain(written.proposed[lang]),
      isTrue: written.isTrue,
      right: plain(written.correct[lang]),
      explanation: plain(written.explanation[lang]),
    };

  const topic = pick(testCategories(chapter, lang), rng);
  if (!topic) throw new Error(`The ${chapter} chapter has no topics`);
  const hasMaker = questionCategories(chapter, lang).some((c) => c.key === topic.key);
  const fixed = fixedQuestions(chapter, lang).filter((q) => q.category === topic.key);
  let question: GeneratedQuestion | undefined;
  if (hasMaker && (fixed.length === 0 || rng() < GENERATED_SHARE))
    question = generateQuestion(chapter, topic.key, lang, rng);
  else question = pick(fixed, rng) ?? generateQuestion(chapter, topic.key, lang, rng);
  const isTrue = rng() < 0.5;
  const [right, ...wrongs] = question.options;
  return {
    id: `${chapter}-${topic.key}-${Math.floor(rng() * 1e9)}`,
    topic: topic.name,
    icon: question.icon,
    question: question.text,
    proposed: isTrue ? right : (pick(wrongs, rng) ?? right),
    isTrue,
    right,
    explanation: question.explanation,
  };
}

/** A 60-second round: right → +1 and the streak grows; wrong → the streak resets and 3 s are lost. */
export type Round = {
  startedAt: number;
  penaltyMs: number;
  score: number;
  streak: number;
  best: number;
  current: TrueFalseItem;
  missed: { item: TrueFalseItem; answer: boolean }[];
  endedAt: number | null;
};

export function startRound(first: TrueFalseItem, now: number): Round {
  return {
    startedAt: now,
    penaltyMs: 0,
    score: 0,
    streak: 0,
    best: 0,
    current: first,
    missed: [],
    endedAt: null,
  };
}

/** Counted from the start time (like the exam), so time in the background is not lost track of. */
export function timeLeft(round: Round, now: number): number {
  const end = round.endedAt ?? now;
  return Math.max(0, ROUND_MS - round.penaltyMs - (end - round.startedAt));
}

export function tickRound(round: Round, now: number): Round {
  if (round.endedAt !== null || timeLeft(round, now) > 0) return round;
  return { ...round, endedAt: now };
}

export function answerRound(
  round: Round,
  answer: boolean,
  next: TrueFalseItem,
  now: number,
): Round {
  if (round.endedAt !== null) return round;
  if (timeLeft(round, now) <= 0) return { ...round, endedAt: now };
  const right = answer === round.current.isTrue;
  const answered: Round = right
    ? {
        ...round,
        score: round.score + 1,
        streak: round.streak + 1,
        best: Math.max(round.best, round.streak + 1),
      }
    : {
        ...round,
        streak: 0,
        penaltyMs: round.penaltyMs + PENALTY_MS,
        missed: [...round.missed, { item: round.current, answer }],
      };
  if (timeLeft(answered, now) <= 0) return { ...answered, endedAt: now };
  return { ...answered, current: next };
}
