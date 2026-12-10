import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';

import type { UserDb } from './userDb';

/** A studied flashcard's place in the review schedule. Days are the phone's local `YYYY-MM-DD`. */
export type CardReview = {
  cardId: string;
  chapter: FiqhChapter;
  /** "Know" answers in a row; 0 after "Again". */
  step: number;
  /** The day it is next due. */
  dueDay: string;
  /** The day it was first studied (new cards per day). */
  firstDay: string;
  /** The day it was last studied ("studied today"). */
  lastDay: string;
};

type Row = Omit<CardReview, 'chapter'> & { chapter: string };

/** Every saved review. Rows with values this version doesn't know (another app version) are left out. */
export async function listCardReviews(db: UserDb): Promise<CardReview[]> {
  const rows = await db.all<Row>(
    `SELECT card_id AS cardId, chapter, step, due_day AS dueDay, first_day AS firstDay,
      last_day AS lastDay FROM flashcard_reviews ORDER BY card_id`,
    [],
  );
  return rows.flatMap((row) => {
    const chapter = FiqhChapterSchema.safeParse(row.chapter);
    return chapter.success && row.step >= 0 ? [{ ...row, chapter: chapter.data }] : [];
  });
}

/** Saves a card's review, replacing the one before. Callers announce the change (notifyUserDataChanged). */
export async function saveCardReview(db: UserDb, review: CardReview, now: number): Promise<void> {
  await db.run(
    `INSERT OR REPLACE INTO flashcard_reviews
      (card_id, chapter, step, due_day, first_day, last_day, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      review.cardId,
      review.chapter,
      review.step,
      review.dueDay,
      review.firstDay,
      review.lastDay,
      now,
    ],
  );
}
