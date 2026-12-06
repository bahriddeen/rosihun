import { type BookId, BookIdSchema } from '@/content/schema/book';
import type { Anchor } from '@/features/reader/anchor';

import { newId } from './ids';
import type { UserDb } from './userDb';

/** 0 yellow, 1 green, 2 blue, 3 rose (HIGHLIGHT_COLOURS). */
export type HighlightColor = 0 | 1 | 2 | 3;

export type Highlight = {
  id: string;
  bookId: BookId;
  /** The chapter it was made in (updated when a content update moves its text). */
  chapterId: string;
  anchor: Anchor;
  color: HighlightColor;
  /** Null: a highlight without a note. */
  note: string | null;
  /** Its text was not found after a content update (kept, shown in the notes list). */
  orphaned: boolean;
  createdAt: number;
  updatedAt: number;
};

type Row = {
  id: string;
  bookId: string;
  chapterId: string;
  startParagraphId: string;
  startOffset: number;
  endParagraphId: string;
  endOffset: number;
  quote: string;
  prefix: string;
  suffix: string;
  color: number;
  note: string | null;
  orphaned: number;
  createdAt: number;
  updatedAt: number;
};

const SELECT = `SELECT id, book_id AS bookId, chapter_id AS chapterId,
  start_paragraph_id AS startParagraphId, start_offset AS startOffset,
  end_paragraph_id AS endParagraphId, end_offset AS endOffset, quote, prefix, suffix, color, note,
  orphaned, created_at AS createdAt, updated_at AS updatedAt
  FROM highlights`;

const isColor = (n: number): n is HighlightColor => n === 0 || n === 1 || n === 2 || n === 3;

/** A row as the app uses it; a row from a book or colour this version does not know is left out. */
function toHighlight(row: Row): Highlight[] {
  const bookId = BookIdSchema.safeParse(row.bookId);
  if (!bookId.success || !isColor(row.color)) return [];
  return [
    {
      id: row.id,
      bookId: bookId.data,
      chapterId: row.chapterId,
      anchor: {
        startParagraphId: row.startParagraphId,
        startOffset: row.startOffset,
        endParagraphId: row.endParagraphId,
        endOffset: row.endOffset,
        quote: row.quote,
        prefix: row.prefix,
        suffix: row.suffix,
      },
      color: row.color,
      note: row.note,
      orphaned: row.orphaned === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    },
  ];
}

export async function addHighlight(
  db: UserDb,
  highlight: {
    bookId: BookId;
    chapterId: string;
    anchor: Anchor;
    color: HighlightColor;
    note?: string;
  },
  now: number = Date.now(),
): Promise<string> {
  const id = newId();
  const { anchor } = highlight;
  await db.run(
    `INSERT INTO highlights (id, book_id, chapter_id, start_paragraph_id, start_offset,
       end_paragraph_id, end_offset, quote, prefix, suffix, color, note, orphaned, created_at,
       updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      highlight.bookId,
      highlight.chapterId,
      anchor.startParagraphId,
      anchor.startOffset,
      anchor.endParagraphId,
      anchor.endOffset,
      anchor.quote,
      anchor.prefix,
      anchor.suffix,
      highlight.color,
      highlight.note ?? null,
      now,
      now,
    ],
  );
  return id;
}

export type HighlightChange = {
  color?: HighlightColor;
  /** Null removes the note. */
  note?: string | null;
  anchor?: Anchor;
  chapterId?: string;
  orphaned?: boolean;
};

export async function updateHighlight(
  db: UserDb,
  id: string,
  change: HighlightChange,
  now: number = Date.now(),
): Promise<void> {
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  const set = (column: string, value: string | number | null) => {
    sets.push(`${column} = ?`);
    params.push(value);
  };
  if (change.color !== undefined) set('color', change.color);
  if (change.note !== undefined) set('note', change.note);
  if (change.chapterId !== undefined) set('chapter_id', change.chapterId);
  if (change.orphaned !== undefined) set('orphaned', change.orphaned ? 1 : 0);
  if (change.anchor) {
    set('start_paragraph_id', change.anchor.startParagraphId);
    set('start_offset', change.anchor.startOffset);
    set('end_paragraph_id', change.anchor.endParagraphId);
    set('end_offset', change.anchor.endOffset);
    set('quote', change.anchor.quote);
    set('prefix', change.anchor.prefix);
    set('suffix', change.anchor.suffix);
  }
  set('updated_at', now);
  await db.run(`UPDATE highlights SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
}

export async function deleteHighlight(db: UserDb, id: string): Promise<void> {
  await db.run('DELETE FROM highlights WHERE id = ?', [id]);
}

/**
 * The highlights to draw in a chapter: those made in it, and those whose first paragraph is in it now
 * (a content update moved the paragraph here). `paragraphIds`: the chapter's paragraphs.
 */
export async function highlightsForChapter(
  db: UserDb,
  chapterId: string,
  paragraphIds: readonly string[],
): Promise<Highlight[]> {
  const rows = await db.all<Row>(
    `${SELECT}
     WHERE chapter_id = ? OR start_paragraph_id IN (SELECT value FROM json_each(?))
     ORDER BY created_at, id`,
    [chapterId, JSON.stringify(paragraphIds)],
  );
  return rows.flatMap(toHighlight);
}

/** Highlights, newest first: all of them or a book's (the notes list). */
export async function listHighlights(
  db: UserDb,
  filter: { bookId?: BookId },
): Promise<Highlight[]> {
  const rows = filter.bookId
    ? await db.all<Row>(`${SELECT} WHERE book_id = ? ORDER BY created_at DESC, id DESC`, [
        filter.bookId,
      ])
    : await db.all<Row>(`${SELECT} ORDER BY created_at DESC, id DESC`, []);
  return rows.flatMap(toHighlight);
}
