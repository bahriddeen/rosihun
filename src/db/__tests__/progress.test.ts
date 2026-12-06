import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import {
  getPosition,
  lastRead,
  lastReadInBook,
  progressOfBook,
  readingSummary,
  savePosition,
} from '../progress';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const at = (chapterId: string, progress: number, paragraphId = `${chapterId}-p1`) => ({
  bookId: chapterId.split('-')[0] as 'quduri' | 'jawhara',
  chapterId,
  paragraphId,
  offset: 0.25,
  progress,
});

test('two saves of a chapter keep one row: the latest place and the furthest point', async () => {
  await savePosition(db, at('quduri-k01-1', 0.6), 1000);
  await savePosition(db, at('quduri-k01-1', 0.2, 'quduri-k01-p0002'), 2000);
  const rows = await db.all<{ n: number }>('SELECT count(*) AS n FROM chapter_progress', []);
  expect(rows[0]?.n).toBe(1);
  expect(await getPosition(db, 'quduri-k01-1')).toEqual({
    paragraphId: 'quduri-k01-p0002',
    offset: 0.25,
    progress: 0.2,
    maxProgress: 0.6,
  });
});

test('a chapter never opened has no position', async () => {
  expect(await getPosition(db, 'quduri-k09-1')).toBeNull();
});

test('the last read chapter is the newest, overall and per book', async () => {
  expect(await lastRead(db)).toBeNull();
  await savePosition(db, at('quduri-k02-1', 0.1), 1000);
  await savePosition(db, at('jawhara-k01-1', 0.1), 3000);
  await savePosition(db, at('quduri-k01-1', 0.1), 2000);
  expect(await lastRead(db)).toEqual({
    bookId: 'jawhara',
    chapterId: 'jawhara-k01-1',
    updatedAt: 3000,
  });
  expect(await lastReadInBook(db, 'quduri')).toBe('quduri-k01-1');
  expect(await lastReadInBook(db, 'lubab')).toBeNull();
});

test('the progress of a book: each chapter’s furthest point', async () => {
  await savePosition(db, at('quduri-k01-1', 1), 1000);
  await savePosition(db, at('quduri-k01-1', 0.3), 1500);
  await savePosition(db, at('quduri-k02-1', 0.4), 2000);
  await savePosition(db, at('jawhara-k01-1', 0.9), 3000);
  expect(await progressOfBook(db, 'quduri')).toEqual(
    new Map([
      ['quduri-k01-1', 1],
      ['quduri-k02-1', 0.4],
    ]),
  );
});

test('the reading summary: last chapter, last chapter per book, every chapter’s progress', async () => {
  await savePosition(db, at('quduri-k01-1', 0.5), 1000);
  await savePosition(db, at('jawhara-k02-1', 0.2), 2000);
  await savePosition(db, at('quduri-k02-1', 0.1), 3000);
  const summary = await readingSummary(db);
  expect(summary.last).toEqual({ bookId: 'quduri', chapterId: 'quduri-k02-1' });
  expect(summary.lastByBook).toEqual({ quduri: 'quduri-k02-1', jawhara: 'jawhara-k02-1' });
  expect(summary.progress.get('quduri-k01-1')).toBe(0.5);
  expect(summary.progress.size).toBe(3);
});
