import type { Lang } from '@/content/schema/common';
import type { FiqhChapter } from '@/content/schema/fiqh';
import {
  fixedQuestions,
  generateQuestion,
  type GeneratedQuestion,
  questionCategories,
  testCategories,
} from '@/features/fiqh/questions';
import { deviceEmoji } from '@/features/fiqh/emoji';
import { plainText } from '@/features/fiqh/richText';

import { type PracticeQuestion, shuffled, shuffleOptions } from './practice';

/** How often a topic with a question maker still takes one of its fixed questions (the client's 25 %). */
const FIXED_SHARE = 0.25;

/**
 * A fiqh chapter test, picked the way the client's quiz apps do (`buildQs` in
 * `resources/QUİZ uçun namuna/Zekat_Quiz_Uygulamasi.html`, the same in all three): the chosen topics
 * take turns (one after another; the client's `(out.length + guard) % n` skips every other topic when an
 * even number is chosen, so a plain turn counter is used instead); a topic without a question maker, or (one time in four) one with fixed questions left,
 * takes its next fixed question; otherwise a new one is generated. No question text twice; the list
 * is shuffled, then each question's options, with the right one (the engine's first) followed.
 */
export function fiqhPracticeQuestions(
  chapter: FiqhChapter,
  categoryKeys: readonly string[],
  lang: Lang,
  count: number,
  rng: () => number,
): PracticeQuestion[] {
  const keys = [...categoryKeys];
  if (keys.length === 0 || count <= 0) return [];
  const makers = new Set(questionCategories(chapter, lang).map((c) => c.key));
  const topics = new Map(testCategories(chapter, lang).map((c) => [c.key, c]));
  const fixed = fixedQuestions(chapter, lang);
  const pools = new Map(
    keys.map((key) => [
      key,
      shuffled(
        fixed.filter((q) => q.category === key),
        rng,
      ),
    ]),
  );

  const picked: GeneratedQuestion[] = [];
  const used = new Set<string>();
  let turn = 0;
  while (picked.length < count && turn < count * 40) {
    const key = keys[turn++ % keys.length] as string;
    const pool = pools.get(key) ?? [];
    const hasMaker = makers.has(key);
    let question: GeneratedQuestion | null = null;
    if (!hasMaker || (pool.length > 0 && rng() < FIXED_SHARE)) question = pool.pop() ?? null;
    if (question === null && hasMaker) question = generateQuestion(chapter, key, lang, rng);
    if (question === null) continue;
    const text = plainText(question.text);
    if (used.has(text)) continue;
    used.add(text);
    picked.push(question);
  }

  return shuffled(picked, rng).map((question, i) => {
    const { options, answer } = shuffleOptions(question.options, 0, rng);
    const topic = topics.get(question.category);
    const icon = topic?.icon || question.icon || null;
    return {
      id: `${chapter}-${i + 1}`,
      source: 'fiqh',
      topic: {
        id: question.category,
        label: topic?.name ?? question.category,
        // An emoji this phone cannot draw (🪙 before Android 11) becomes its look-alike.
        icon: icon === null ? null : deviceEmoji(icon),
      },
      text: question.text,
      options,
      answer,
      explanation: question.explanation,
      passage: null,
      commentary: null,
    };
  });
}

/**
 * How many questions a test of these topics can have: no limit when one of them is generated; else
 * only the fixed questions there are (Zakat's 21 "who receives zakat" questions).
 */
export function fiqhQuestionLimit(
  chapter: FiqhChapter,
  categoryKeys: readonly string[],
  lang: Lang,
): number {
  const makers = new Set(questionCategories(chapter, lang).map((c) => c.key));
  if (categoryKeys.some((key) => makers.has(key))) return Infinity;
  const keys = new Set(categoryKeys);
  return fixedQuestions(chapter, lang).filter((q) => keys.has(q.category)).length;
}
