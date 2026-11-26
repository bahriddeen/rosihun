import { z } from 'zod';

import { IdSchema, LocalizedSchema } from './common';

const text = z.string().trim().min(1);
const fourOptions = z.tuple([text, text, text, text]);

/** Where a passage sits in a book: a run of paragraphs, in book order. Filled in by the linking step. */
export const PassageLinkSchema = z.object({
  chapterId: IdSchema,
  paragraphIds: z.array(IdSchema).min(1),
});
export type PassageLink = z.infer<typeof PassageLinkSchema>;

const ArabicExcerptSchema = z.object({ text, link: PassageLinkSchema.nullable() });

/** One Quduri test question, in all three languages (`content/tests/quduri/questions.json`). */
export const QuestionSchema = z.object({
  id: IdSchema,
  volume: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  /** The question's number inside its volume, as printed in the source. */
  number: z.number().int().positive(),
  topicId: IdSchema,
  sectionId: IdSchema.nullable(),
  text: LocalizedSchema,
  options: z.object({ uz: fourOptions, tr: fourOptions, ar: fourOptions }),
  /** Index of the right option (0 = A). */
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  /** false when an option refers to the others ("all of the above"), so the app keeps their order. */
  shuffle: z.boolean(),
  /** The Quduri text the question is about (Arabic). */
  passage: ArabicExcerptSchema,
  /** The al-Jawhara commentary excerpt (Arabic). */
  commentary: ArabicExcerptSchema,
});
export type Question = z.infer<typeof QuestionSchema>;

/** A test topic = a Quduri kitab (`content/tests/quduri/topics.json`). Its ID is the kitab's ID. */
export const TopicSchema = z.object({
  id: IdSchema,
  order: z.number().int().positive(),
  volume: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  titles: LocalizedSchema,
  sections: z.array(z.object({ id: IdSchema, titles: LocalizedSchema })),
  questionCount: z.number().int().positive(),
});
export type Topic = z.infer<typeof TopicSchema>;
