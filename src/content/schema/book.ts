import { z } from 'zod';

import { IdSchema, LocalizedSchema } from './common';

export const BookIdSchema = z.enum(['quduri', 'jawhara', 'lubab']);
export type BookId = z.infer<typeof BookIdSchema>;

/** One reading chapter. A long kitab is split into parts; short ones have a single part. */
export const ChapterRefSchema = z.object({
  /** `<kitabId>-<part>`, e.g. `jawhara-k02-3`. */
  id: IdSchema,
  /** The kitab's permanent ID, e.g. `jawhara-k02` (`-k00` is the introduction). Topics point here. */
  kitabId: IdSchema,
  /** File name in `chapters/` without `.md`, e.g. `k02-3`. */
  key: z.string().regex(/^k\d{2}-\d+$/),
  kitabIndex: z.number().int().nonnegative(),
  part: z.number().int().positive(),
  partCount: z.number().int().positive(),
  /** The kitab title (Arabic). */
  title: z.string().min(1),
  /** The first heading of the part, for parts after the first. */
  subtitle: z.string().nullable(),
  paragraphCount: z.number().int().positive(),
  charCount: z.number().int().positive(),
});
export type ChapterRef = z.infer<typeof ChapterRefSchema>;

/** `content/books/<id>/book.json`. */
export const BookSchema = z.object({
  id: BookIdSchema,
  titles: LocalizedSchema,
  authors: LocalizedSchema,
  /** Publication details from the source file (al-Jawhara's Shamela header). */
  source: z.array(z.string()),
  chapters: z.array(ChapterRefSchema).min(1),
});
export type Book = z.infer<typeof BookSchema>;
