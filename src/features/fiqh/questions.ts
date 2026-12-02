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
  /** Data for the calculation workshop exercise (Phase 4), or null. */
  workshop: unknown;
};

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
    name: lang === 'uz' ? toNewUzbek(name).text : name,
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
    workshop: raw.work ?? null,
  };
}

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
