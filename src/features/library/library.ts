import type { TFunction } from 'i18next';

import { getAccess, listBooks, listTopics, type ContentDb } from '@/content/queries';
import type { Access } from '@/content/schema/access';
import type { Book } from '@/content/schema/book';
import type { Lang, Localized, Tier } from '@/content/schema/common';
import type { Topic } from '@/content/schema/tests';
import { canAccess } from '@/features/premium/access';
import { isolate } from '@/lib/bidi';

/** One lesson = one kitab of a book (its reading parts together), as the Library and Book screens list them. */
export type Lesson = {
  kitabId: string;
  /** The kitab's number in the book; null for the introduction (`k00`). */
  number: number | null;
  arabicTitle: string;
  /** Uzbek / Turkish / Arabic title from the Quduri test topics; null where there is none (the commentaries). */
  title: Localized | null;
  firstChapterId: string;
  chapterIds: string[];
  /** The Quduri test topic for this kitab, if any. */
  topicId: string | null;
  questionCount: number;
};

export type LibraryBook = {
  book: Book;
  tier: Tier;
  /** Premium book and Premium not unlocked. */
  locked: boolean;
  lessons: Lesson[];
  questionCount: number;
};

export function lessonsOf(book: Book, topics: readonly Topic[]): Lesson[] {
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const lessons: Lesson[] = [];
  for (const chapter of book.chapters) {
    const current = lessons.at(-1);
    if (current?.kitabId === chapter.kitabId) {
      current.chapterIds.push(chapter.id);
      continue;
    }
    const topic = topicById.get(chapter.kitabId);
    const number = Number(chapter.key.slice(1, 3));
    lessons.push({
      kitabId: chapter.kitabId,
      number: number === 0 ? null : number,
      arabicTitle: chapter.title,
      title: topic?.titles ?? null,
      firstChapterId: chapter.id,
      chapterIds: [chapter.id],
      topicId: topic?.id ?? null,
      questionCount: topic?.questionCount ?? 0,
    });
  }
  return lessons;
}

export function buildLibrary(
  books: readonly Book[],
  access: Access,
  topics: readonly Topic[],
  premium: boolean,
): LibraryBook[] {
  return books.map((book) => {
    const lessons = lessonsOf(book, topics);
    return {
      book,
      tier: access.books[book.id],
      locked: !canAccess(access, { kind: 'book', id: book.id }, premium),
      lessons,
      questionCount: lessons.reduce((sum, lesson) => sum + lesson.questionCount, 0),
    };
  });
}

export async function loadLibrary(db: ContentDb, premium: boolean): Promise<LibraryBook[]> {
  const [books, access, topics] = await Promise.all([listBooks(db), getAccess(db), listTopics(db)]);
  return buildLibrary(books, access, topics, premium);
}

/** A lesson's title in the UI language: the translated topic title, else the Arabic kitab title (isolated in Latin text). */
export function lessonTitle(lesson: Lesson, language: Lang): string {
  const title = lesson.title?.[language];
  if (title) return title;
  return language === 'ar' ? lesson.arabicTitle : isolate(lesson.arabicTitle);
}

/** "1-dars" / "1. ders" / "الدرس 1", or "Introduction" for the `k00` lesson. */
export function lessonNumberLabel(lesson: Lesson, t: TFunction): string {
  return lesson.number === null ? t('home.intro') : t('home.lessonLabel', { n: lesson.number });
}
