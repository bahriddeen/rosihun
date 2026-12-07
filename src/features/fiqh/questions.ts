import { z } from 'zod';

import type { Lang } from '@/content/schema/common';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { localizeMoney } from '@/content/text/currency';
import { toNewUzbek } from '@/content/text/uzbek';

import fastingEngine from '../../../content/fiqh/fasting/engine';
import najasatEngine from '../../../content/fiqh/najasat/engine';
import zakatEngine from '../../../content/fiqh/zakat/engine';
import type { QuizEngine } from './engineTypes';
import { type RichText, toRichText } from './richText';
import { createRng } from './rng';

/**
 * Generated fiqh questions ("A man has 37 camels…"), made by the client's own question makers, copied
 * unchanged into content/fiqh/<chapter>/engine.js (the owner's decision of 26 Nov 2026), and handed to
 * our screens as marked text in the requested language, so they show in the app's own design.
 */

const ENGINES: Record<FiqhChapter, QuizEngine> = {
  zakat: zakatEngine,
  najasat: najasatEngine,
  fasting: fastingEngine,
};

const RawQuestionSchema = z.object({
  cat: z.string(),
  q: z.string().min(1),
  o: z.array(z.string().min(1)).length(4),
  e: z.string(),
  ic: z.string().optional(),
  work: z.unknown().optional(),
});

export type GeneratedQuestion = {
  chapter: FiqhChapter;
  category: string;
  /** The category's emoji, as in the client's app. */
  icon: string;
  text: RichText;
  /** Four options; the first is the right one, so shuffle them before showing. */
  options: [RichText, RichText, RichText, RichText];
  explanation: RichText;
  /** What the calculation workshop asks for, when the question has a counted answer; else null. */
  workshop: Workshop | null;
};

/**
 * The calculation workshop's answer: animals to give from a herd (any listed solution is right; an empty
 * one means nothing is due), or a number with its unit (null = nothing is due: the "none" button).
 */
export type Workshop =
  | { type: 'herd'; keys: string[]; solutions: Record<string, number>[] }
  | { type: 'num'; value: number | null; unit: string };

const RawWorkSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('herd'),
    keys: z.array(z.string()).min(1),
    sol: z.array(z.record(z.string(), z.number())).min(1),
  }),
  z.object({ type: z.literal('num'), val: z.number().nullable(), unit: z.string().min(1) }),
]);

export type QuestionCategory = { key: string; name: string; icon: string };

/**
 * Runs `task` with a chapter's engine set to `lang` and `rng`. The engines keep both as module state, so
 * they are set before every use; nothing should call an engine without going through here.
 */
export function runEngine<T>(
  chapter: FiqhChapter,
  lang: Lang,
  rng: () => number,
  task: (engine: QuizEngine) => T,
): T {
  const engine = ENGINES[chapter];
  engine.setLang(lang);
  engine.setRng(rng);
  return task(engine);
}

function category(engine: QuizEngine, key: string, lang: Lang): QuestionCategory {
  const name = engine.UI[lang]?.cats?.[key] ?? key;
  return {
    key,
    name: uzbek(name, lang),
    icon: engine.CAT_IC[key] ?? '',
  };
}

/** The kinds of generated questions a chapter has (e.g. Zakat: camels, cows, sheep, crops, cash, fitr). */
export function questionCategories(chapter: FiqhChapter, lang: Lang): QuestionCategory[] {
  const engine = ENGINES[chapter];
  return Object.keys(engine.GENS).map((key) => category(engine, key, lang));
}

/**
 * The topics of a chapter's test, in the engine's order (`CAT_IC`): the generated kinds plus those with
 * only fixed questions (Zakat's "who receives zakat"), as the client's app lists them.
 */
export function testCategories(chapter: FiqhChapter, lang: Lang): QuestionCategory[] {
  const engine = ENGINES[chapter];
  return Object.keys(engine.CAT_IC).map((key) => category(engine, key, lang));
}

/** An engine's raw question as marked text in `lang`, with the money named the app's way. */
function fromRaw(
  chapter: FiqhChapter,
  engine: QuizEngine,
  raw: z.infer<typeof RawQuestionSchema>,
  lang: Lang,
): GeneratedQuestion {
  // The engines write Turkish lira in every language; the app names it söm / TL / dirham (localizeMoney).
  const text = (html: string) => toRichText(localizeMoney(html, lang), lang);
  const [a = [], b = [], c = [], d = []] = raw.o.map(text);
  return {
    chapter,
    category: raw.cat,
    icon: raw.ic ?? engine.CAT_IC[raw.cat] ?? '',
    text: text(raw.q),
    options: [a, b, c, d],
    explanation: text(raw.e),
    workshop: workshopOf(raw.work, lang),
  };
}

/** The engine's `work`, with its unit in `lang` (Uzbek letters, the app's money name). */
function workshopOf(raw: unknown, lang: Lang): Workshop | null {
  if (raw === undefined || raw === null) return null;
  const work = RawWorkSchema.parse(raw);
  if (work.type === 'herd') return { type: 'herd', keys: work.keys, solutions: work.sol };
  return { type: 'num', value: work.val, unit: localizeMoney(uzbek(work.unit, lang), lang) };
}

const uzbek = (text: string, lang: Lang) => (lang === 'uz' ? toNewUzbek(text).text : text);

export function generateQuestion(
  chapter: FiqhChapter,
  category: string,
  lang: Lang,
  rng: () => number,
): GeneratedQuestion {
  return runEngine(chapter, lang, rng, (engine) => {
    const make = engine.GENS[category];
    if (make === undefined)
      throw new Error(`The ${chapter} chapter has no question maker "${category}"`);
    return { ...fromRaw(chapter, engine, RawQuestionSchema.parse(make()), lang), category };
  });
}

/**
 * A chapter's fixed (written, not generated) questions, in the engine's order, the right option first.
 * Some topics have only these (Zakat's "who receives zakat").
 */
export function fixedQuestions(chapter: FiqhChapter, lang: Lang): GeneratedQuestion[] {
  // The list does not use randomness; a fixed seed keeps the engine away from Math.random anyway.
  return runEngine(chapter, lang, createRng(1), (engine) =>
    z
      .array(RawQuestionSchema)
      .parse(engine.concepts())
      .map((raw) => fromRaw(chapter, engine, raw, lang)),
  );
}

/** The categories of the calculation workshop: the question makers whose questions carry `work`. */
const WORKSHOP_CATEGORIES: Record<FiqhChapter, readonly string[]> = {
  zakat: ['deve', 'inek', 'koyun', 'ekin', 'nakit', 'fitre'],
  fasting: ['ozur', 'mesail'],
  najasat: [],
};

export function workshopCategories(chapter: FiqhChapter): string[] {
  return [...WORKSHOP_CATEGORIES[chapter]];
}

/**
 * A workshop problem: the engine is asked again until its question carries `work` (a few cow questions
 * ask about the rule, not a count).
 */
export function workshopProblem(
  chapter: FiqhChapter,
  category: string,
  lang: Lang,
  rng: () => number,
): { question: GeneratedQuestion; work: Workshop } {
  if (!WORKSHOP_CATEGORIES[chapter].includes(category))
    throw new Error(`The ${chapter} chapter has no workshop category "${category}"`);
  for (let attempt = 0; attempt < 50; attempt++) {
    const question = generateQuestion(chapter, category, lang, rng);
    if (question.workshop) return { question, work: question.workshop };
  }
  throw new Error(`No workshop problem from ${chapter}/${category}`);
}

/** The client's hint for a workshop category ("First look at which range the number is in…"). */
export function hintFor(chapter: FiqhChapter, category: string, lang: Lang): string {
  return uzbek(ENGINES[chapter].UI[lang]?.hints?.[category] ?? '', lang);
}

/** One issue of the Najasat rulings table and each imam's ruling on it. */
export type RulingsItem = {
  word: string;
  icon: string;
  /** Every imam's ruling and its basis, shown with "Show basis". */
  why: string;
  groups: { imam: string; options: string[]; answer: number }[];
};
export type RulingsSet = { name: string; items: RulingsItem[] };

const RawMatrixSchema = z.array(
  z.object({
    name: z.string().min(1),
    items: z.array(
      z.object({
        word: z.string().min(1),
        ic: z.string().optional(),
        why: z.string(),
        groups: z
          .array(z.object({ l: z.string().min(1), o: z.array(z.string()).min(2), a: z.number() }))
          .min(1),
      }),
    ),
  }),
);

/** The Najasat rulings table (the client's `matrixSets`): blood, animals, other. */
export function rulingsSets(lang: Lang): RulingsSet[] {
  return runEngine('najasat', lang, createRng(1), (engine) => {
    if (!engine.matrixSets) return [];
    const text = (value: string) => uzbek(value, lang);
    return RawMatrixSchema.parse(engine.matrixSets()).map((set) => ({
      name: text(set.name),
      items: set.items.map((item) => ({
        word: text(item.word),
        icon: item.ic ?? '',
        why: text(item.why),
        groups: item.groups
          .filter((group) => group.a >= 0 && group.a < group.o.length)
          .map((group) => ({ imam: text(group.l), options: group.o.map(text), answer: group.a })),
      })),
    }));
  });
}
