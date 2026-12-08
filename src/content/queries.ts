import { z } from 'zod';

import { type Access, AccessSchema } from './schema/access';
import { type Book, type BookId, BookIdSchema, BookSchema } from './schema/book';
import type { Lang } from './schema/common';
import {
  FIQH_ITEM_SCHEMAS,
  type FiqhChapter,
  type FiqhItem,
  type FiqhKind,
  type FiqhTables,
  FiqhTablesSchema,
  type ResourcesTab,
  ResourcesTabSchema,
} from './schema/fiqh';
import { type Question, QuestionSchema, type Topic, TopicSchema } from './schema/tests';
import { normalizeArabic } from './text/arabic';
import { htmlToPlainText } from './text/html';
import { toNewUzbek } from './text/uzbek';

/**
 * Typed reads from content.db (layout: scripts/content/db/schema.sql). Every JSON record is checked with
 * the same Zod schema the build used, so a broken file fails loudly with the table and row it came from.
 * The functions take the small `ContentDb` interface: the app passes expo-sqlite's database, tests a
 * Node SQLite adapter.
 */

export type BindValue = string | number | null;
export type ContentDb = {
  getAllAsync<T>(source: string, params: BindValue[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: BindValue[]): Promise<T | null>;
};

export class ContentDataError extends Error {
  constructor(where: string, detail: string) {
    super(`content.db ${where}: ${detail}`);
    this.name = 'ContentDataError';
  }
}

function parseRecord<S extends z.ZodType>(schema: S, json: string, where: string): z.infer<S> {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    throw new ContentDataError(where, 'not valid JSON');
  }
  const result = schema.safeParse(value);
  if (!result.success) throw new ContentDataError(where, z.prettifyError(result.error).replace(/\s*\n\s*/g, ' '));
  return result.data;
}

type DataRow = { id: string; data: string };

// Books and chapters

export async function listBooks(db: ContentDb): Promise<Book[]> {
  const rows = await db.getAllAsync<DataRow>('SELECT id, data FROM books ORDER BY ord', []);
  return rows.map((r) => parseRecord(BookSchema, r.data, `books ${r.id}`));
}

export async function getBook(db: ContentDb, id: string): Promise<Book | null> {
  const row = await db.getFirstAsync<DataRow>('SELECT id, data FROM books WHERE id = ?', [id]);
  return row === null ? null : parseRecord(BookSchema, row.data, `books ${row.id}`);
}

const ChapterSummarySchema = z.object({
  id: z.string(),
  kitabId: z.string(),
  kitabIndex: z.number().int(),
  part: z.number().int(),
  partCount: z.number().int(),
  title: z.string(),
  subtitle: z.string().nullable(),
});
export type ChapterSummary = z.infer<typeof ChapterSummarySchema>;

const CHAPTER_COLUMNS =
  'id, kitab_id AS kitabId, kitab_index AS kitabIndex, part, part_count AS partCount, title, subtitle';

/** A book's reading chapters, in order (a long kitab has several parts). */
export async function listChapters(db: ContentDb, bookId: string): Promise<ChapterSummary[]> {
  const rows = await db.getAllAsync<unknown>(`SELECT ${CHAPTER_COLUMNS} FROM chapters WHERE book_id = ? ORDER BY ord`, [bookId]);
  return rows.map((r) => ChapterSummarySchema.parse(r));
}

const ParagraphSchema = z.object({ id: z.string(), kind: z.enum(['h1', 'h2', 'h3', 'p']), html: z.string() });
export type ChapterContent = ChapterSummary & {
  bookId: BookId;
  /** Every heading and paragraph as its own HTML (with its permanent ID), in reading order. */
  paragraphs: z.infer<typeof ParagraphSchema>[];
  /** The footnotes, shown after the paragraphs; null when the chapter has none. */
  notesHtml: string | null;
};

export async function getChapter(db: ContentDb, id: string): Promise<ChapterContent | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT ${CHAPTER_COLUMNS}, book_id AS bookId, notes_html AS notesHtml FROM chapters WHERE id = ?`,
    [id],
  );
  if (row === null) return null;
  const paragraphs = await db.getAllAsync<unknown>('SELECT id, kind, html FROM paragraphs WHERE chapter_id = ? ORDER BY ord', [id]);
  return {
    ...ChapterSummarySchema.parse(row),
    bookId: BookIdSchema.parse(row.bookId),
    paragraphs: paragraphs.map((p) => ParagraphSchema.parse(p)),
    notesHtml: z.string().nullable().parse(row.notesHtml),
  };
}

/**
 * The chapter each paragraph is in now (paragraphs this content no longer has are left out). Finds
 * a highlighted paragraph that a content update moved to another chapter.
 */
export async function chaptersOfParagraphs(db: ContentDb, ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await db.getAllAsync<{ id: string; chapterId: string }>(
    'SELECT id, chapter_id AS chapterId FROM paragraphs WHERE id IN (SELECT value FROM json_each(?))',
    [JSON.stringify([...new Set(ids)])],
  );
  return new Map(rows.map((row) => [row.id, row.chapterId]));
}

// Tests

export async function listTopics(db: ContentDb): Promise<Topic[]> {
  const rows = await db.getAllAsync<DataRow>('SELECT id, data FROM topics ORDER BY ord', []);
  return rows.map((r) => parseRecord(TopicSchema, r.data, `topics ${r.id}`));
}

export type QuestionFilter = {
  volume?: number;
  topicIds?: readonly string[];
  sectionId?: string;
  /** Only these questions (unknown IDs are skipped). */
  ids?: readonly string[];
};

export async function listQuestions(db: ContentDb, filter: QuestionFilter = {}): Promise<Question[]> {
  const where: string[] = [];
  const params: BindValue[] = [];
  if (filter.volume !== undefined) {
    where.push('volume = ?');
    params.push(filter.volume);
  }
  if (filter.topicIds !== undefined) {
    if (filter.topicIds.length === 0) return [];
    where.push(`topic_id IN (${filter.topicIds.map(() => '?').join(', ')})`);
    params.push(...filter.topicIds);
  }
  if (filter.ids !== undefined) {
    if (filter.ids.length === 0) return [];
    where.push(`id IN (${filter.ids.map(() => '?').join(', ')})`);
    params.push(...filter.ids);
  }
  if (filter.sectionId !== undefined) {
    where.push('section_id = ?');
    params.push(filter.sectionId);
  }
  const rows = await db.getAllAsync<DataRow>(
    `SELECT id, data FROM questions${where.length > 0 ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY volume, number`,
    params,
  );
  return rows.map((r) => parseRecord(QuestionSchema, r.data, `questions ${r.id}`));
}

export async function getQuestion(db: ContentDb, id: string): Promise<Question | null> {
  const row = await db.getFirstAsync<DataRow>('SELECT id, data FROM questions WHERE id = ?', [id]);
  return row === null ? null : parseRecord(QuestionSchema, row.data, `questions ${row.id}`);
}

// Fiqh

export async function listFiqhItems<K extends FiqhKind>(db: ContentDb, chapter: FiqhChapter, kind: K): Promise<FiqhItem<K>[]> {
  const rows = await db.getAllAsync<DataRow>('SELECT id, data FROM fiqh_items WHERE chapter = ? AND kind = ? ORDER BY ord', [
    chapter,
    kind,
  ]);
  return rows.map((r) => parseRecord(FIQH_ITEM_SCHEMAS[kind], r.data, `fiqh_items ${r.id}`) as FiqhItem<K>);
}

export async function getFiqhTables(db: ContentDb, chapter: FiqhChapter): Promise<FiqhTables | null> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM fiqh_tables WHERE chapter = ?', [chapter]);
  return row === null ? null : parseRecord(FiqhTablesSchema, row.data, `fiqh_tables ${chapter}`);
}

// Documents and pages

async function getDocument<S extends z.ZodType>(db: ContentDb, key: string, schema: S): Promise<z.infer<S>> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM documents WHERE key = ?', [key]);
  if (row === null) throw new ContentDataError(`documents ${key}`, 'missing');
  return parseRecord(schema, row.data, `documents ${key}`);
}

/** What is free and what needs Premium (docs/PLAN.md Q2). */
export function getAccess(db: ContentDb): Promise<Access> {
  return getDocument(db, 'access', AccessSchema);
}

/** What the Resources tab lists (docs/PLAN.md Q4). */
export function getResourcesTab(db: ContentDb): Promise<ResourcesTab> {
  return getDocument(db, 'resources-tab', ResourcesTabSchema);
}

export async function getAboutHtml(db: ContentDb, lang: Lang): Promise<string | null> {
  const row = await db.getFirstAsync<{ html: string }>('SELECT html FROM pages WHERE id = ?', [`about-${lang}`]);
  return row?.html ?? null;
}

// Search

/**
 * Turns what the user typed into a safe full-text query: every word quoted (so search syntax is plain
 * text), all words required, and the last one matched as a prefix while typing. Null when nothing is left.
 */
export function ftsQuery(text: string): string | null {
  const words = text.trim().split(/\s+/).filter((word) => word !== '');
  if (words.length === 0) return null;
  return words.map((word, i) => `"${word.replace(/"/g, '""')}"${i === words.length - 1 ? '*' : ''}`).join(' ');
}

export type BookSearchHit = { paragraphId: string; chapterId: string; bookId: string; text: string };

/** Searches the books (Arabic). Harakat, alef forms and punctuation in the query do not matter. */
export async function searchBooks(
  db: ContentDb,
  query: string,
  options: { bookId?: string; limit?: number } = {},
): Promise<BookSearchHit[]> {
  const match = ftsQuery(normalizeArabic(query));
  if (match === null) return [];
  const params: BindValue[] = [match];
  if (options.bookId !== undefined) params.push(options.bookId);
  params.push(options.limit ?? 50);
  const rows = await db.getAllAsync<{ id: string; chapterId: string; bookId: string; html: string }>(
    'SELECT p.id AS id, p.chapter_id AS chapterId, p.book_id AS bookId, p.html AS html ' +
      // CROSS JOIN keeps the search index first: with a book filter SQLite otherwise walks the book's
      // paragraphs and re-runs the match on each (minutes for «ال»).
      'FROM search_paragraphs s CROSS JOIN paragraphs p ON p.seq = s.rowid ' +
      `WHERE search_paragraphs MATCH ?${options.bookId !== undefined ? ' AND p.book_id = ?' : ''} ` +
      'ORDER BY s.rank LIMIT ?',
    params,
  );
  return rows.map((r) => ({ paragraphId: r.id, chapterId: r.chapterId, bookId: r.bookId, text: htmlToPlainText(r.html) }));
}

/** Searches the test questions in one language (Uzbek typed in the old letters works too). */
export async function searchQuestions(db: ContentDb, query: string, lang: Lang, limit = 50): Promise<Question[]> {
  const prepared = lang === 'ar' ? normalizeArabic(query) : lang === 'uz' ? toNewUzbek(query).text : query;
  const match = ftsQuery(prepared);
  if (match === null) return [];
  const rows = await db.getAllAsync<DataRow>(
    'SELECT q.id AS id, q.data AS data FROM search_questions s JOIN questions q ON q.seq = s.rowid ' +
      `WHERE search_questions MATCH ? ORDER BY s.rank LIMIT ?`,
    [`${lang} : (${match})`, limit],
  );
  return rows.map((r) => parseRecord(QuestionSchema, r.data, `questions ${r.id}`));
}
