import { z } from 'zod';

import { IdSchema, LocalizedSchema } from './common';

/**
 * The fiqh chapters' fixed exercises (`content/fiqh/<chapter>/*.json`), in all three languages.
 * Zakat and Najasat come from the client's spreadsheets; Fasting from its HTML app.
 * The random generators are app code (src/features/fiqh/generators), not content.
 */

export const FiqhChapterSchema = z.enum(['zakat', 'najasat', 'fasting']);
export type FiqhChapter = z.infer<typeof FiqhChapterSchema>;

const text = z.string().trim().min(1);
const four = z.tuple([text, text, text, text]);
const number = z.number().int().positive();

/** A multiple-choice question with its explanation. */
export const FiqhQuestionSchema = z.object({
  id: IdSchema,
  number,
  topic: LocalizedSchema,
  text: LocalizedSchema,
  options: z.object({ uz: four, tr: four, ar: four }),
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  explanation: LocalizedSchema,
});

/** A calculation problem (Zakat) or an amount problem (Najasat): the answer is text, with its solution. */
export const FiqhProblemSchema = z.object({
  id: IdSchema,
  number,
  topic: LocalizedSchema,
  text: LocalizedSchema,
  answer: LocalizedSchema,
  solution: LocalizedSchema,
});

/** One pair of a matching exercise; pairs with the same `set` form one exercise. */
export const FiqhMatchingPairSchema = z.object({
  id: IdSchema,
  set: LocalizedSchema,
  left: LocalizedSchema,
  right: LocalizedSchema,
});

/** One item of a sorting exercise: put `item` into `group`; items with the same `set` form one exercise. */
export const FiqhSortingItemSchema = z.object({
  id: IdSchema,
  set: LocalizedSchema,
  item: LocalizedSchema,
  group: LocalizedSchema,
});

/** "Is this answer right?": a question, a proposed answer, whether it is right, and the right answer. */
export const FiqhTrueFalseSchema = z.object({
  id: IdSchema,
  number,
  topic: LocalizedSchema,
  question: LocalizedSchema,
  proposed: LocalizedSchema,
  isTrue: z.boolean(),
  correct: LocalizedSchema,
  explanation: LocalizedSchema,
});

/** A flashcard for the Resources tab and the card of the day. */
export const FiqhFlashcardSchema = z.object({
  id: IdSchema,
  number,
  topic: LocalizedSchema,
  front: LocalizedSchema,
  back: LocalizedSchema,
  explanation: LocalizedSchema,
});

export type FiqhQuestion = z.infer<typeof FiqhQuestionSchema>;
export type FiqhProblem = z.infer<typeof FiqhProblemSchema>;
export type FiqhMatchingPair = z.infer<typeof FiqhMatchingPairSchema>;
export type FiqhSortingItem = z.infer<typeof FiqhSortingItemSchema>;
export type FiqhTrueFalse = z.infer<typeof FiqhTrueFalseSchema>;
export type FiqhFlashcard = z.infer<typeof FiqhFlashcardSchema>;

export const FIQH_ITEM_SCHEMAS = {
  question: FiqhQuestionSchema,
  problem: FiqhProblemSchema,
  matching: FiqhMatchingPairSchema,
  sorting: FiqhSortingItemSchema,
  truefalse: FiqhTrueFalseSchema,
  flashcard: FiqhFlashcardSchema,
} as const;
export type FiqhKind = keyof typeof FIQH_ITEM_SCHEMAS;
export type FiqhItem<K extends FiqhKind> = z.infer<(typeof FIQH_ITEM_SCHEMAS)[K]>;

/** File name (without `.json`) of each kind in `content/fiqh/<chapter>/`. */
export const FIQH_FILES: Record<FiqhKind, string> = {
  question: 'questions',
  problem: 'problems',
  matching: 'matching',
  sorting: 'sorting',
  truefalse: 'truefalse',
  flashcard: 'flashcards',
};

/** A table cell in three languages. Unlike other text it may be empty (a blank corner cell), in every language. */
const CellSchema = z.object({ uz: z.string(), tr: z.string(), ar: z.string() });

/** One reference table ("summary tables" in the quiz apps), with its notes. */
export const FiqhTableSchema = z.object({
  id: IdSchema,
  /** null for a table without its own heading (Najasat's single rulings table). */
  title: LocalizedSchema.nullable(),
  header: z.array(CellSchema).nullable(),
  rows: z.array(z.array(CellSchema)).min(1),
  notes: z.array(LocalizedSchema),
});
export type FiqhTable = z.infer<typeof FiqhTableSchema>;

/** `content/fiqh/<chapter>/tables.json`: a chapter's reference page. */
export const FiqhTablesSchema = z.object({
  chapter: FiqhChapterSchema,
  title: LocalizedSchema,
  intro: z.array(LocalizedSchema),
  tables: z.array(FiqhTableSchema).min(1),
});
export type FiqhTables = z.infer<typeof FiqhTablesSchema>;

/** `content/resources-tab.json`: what the Resources tab lists (docs/PLAN.md Q4). */
export const ResourcesTabSchema = z.object({
  flashcardDecks: z.array(
    z.object({ chapter: FiqhChapterSchema, count: z.number().int().positive() }),
  ),
  tables: z.array(z.object({ chapter: FiqhChapterSchema, tableId: IdSchema })),
});
export type ResourcesTab = z.infer<typeof ResourcesTabSchema>;
