/**
 * The client's quiz-app question makers ("engines"), copied unchanged into content/fiqh/<chapter>/engine.js
 * by `npm run content:build` (the owner's decision of 26 Nov 2026). This describes what each one offers.
 * The engines keep the language and the random function as module state; `questions.ts` sets both
 * before every call, so nothing else should call an engine directly.
 */

/** The engines' language codes. */
export type EngineLang = 'tr' | 'ar' | 'uz';

/** One generated question as an engine returns it: HTML text, the right option first. */
export type RawQuestion = {
  cat: string;
  q: string;
  o: string[];
  e: string;
  ic?: string;
  /** Data for the calculation workshop exercise, when the question has a numeric answer. */
  work?: unknown;
  ans?: string;
};

export type QuizEngine = {
  setRng(rng: () => number): void;
  setLang(lang: EngineLang): void;
  /** One question maker per category, e.g. `GENS.deve()` for camels. */
  GENS: Record<string, () => RawQuestion>;
  CAT_IC: Record<string, string>;
  UI: Record<EngineLang, { cats: Record<string, string>; hints?: Record<string, string> }>;
  concepts(): unknown;
  matchSets(): unknown;
  sortSets(): unknown;
  matrixSets?: () => unknown;
};
