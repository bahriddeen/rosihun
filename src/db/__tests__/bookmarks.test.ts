import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { bookmarkExcerpt, deleteBookmark, listBookmarks, toggleBookmark } from '../bookmarks';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const mark = (
  paragraphId: string,
  chapterId = 'quduri-k01-1',
  bookId: 'quduri' | 'jawhara' = 'quduri',
) => ({
  bookId,
  chapterId,
  paragraphId,
  excerpt: `text of ${paragraphId}`,
});

test('a tap adds a bookmark; a second tap on the same paragraph removes it', async () => {
  expect(await toggleBookmark(db, mark('quduri-k01-p0003'), 1000)).toBe('added');
  expect(await listBookmarks(db, { chapterId: 'quduri-k01-1' })).toEqual([
    expect.objectContaining({
      bookId: 'quduri',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0003',
      excerpt: 'text of quduri-k01-p0003',
      createdAt: 1000,
    }),
  ]);
  expect(await toggleBookmark(db, mark('quduri-k01-p0003'), 2000)).toBe('removed');
  expect(await listBookmarks(db, {})).toEqual([]);
});

test('one bookmark per paragraph', async () => {
  await toggleBookmark(db, mark('quduri-k01-p0003'));
  await toggleBookmark(db, mark('quduri-k01-p0004'));
  await toggleBookmark(db, mark('quduri-k01-p0004'));
  await toggleBookmark(db, mark('quduri-k01-p0004'));
  const rows = await listBookmarks(db, {});
  expect(rows.map((row) => row.paragraphId).sort()).toEqual([
    'quduri-k01-p0003',
    'quduri-k01-p0004',
  ]);
});

test('the list is newest first and can be narrowed to a book or a chapter', async () => {
  await toggleBookmark(db, mark('quduri-k01-p0003'), 1000);
  await toggleBookmark(db, mark('quduri-k02-p0001', 'quduri-k02-1'), 2000);
  await toggleBookmark(db, mark('jawhara-k01-p0001', 'jawhara-k01-1', 'jawhara'), 3000);
  expect((await listBookmarks(db, {})).map((row) => row.paragraphId)).toEqual([
    'jawhara-k01-p0001',
    'quduri-k02-p0001',
    'quduri-k01-p0003',
  ]);
  expect((await listBookmarks(db, { bookId: 'quduri' })).map((row) => row.paragraphId)).toEqual([
    'quduri-k02-p0001',
    'quduri-k01-p0003',
  ]);
  expect(
    (await listBookmarks(db, { chapterId: 'quduri-k02-1' })).map((row) => row.paragraphId),
  ).toEqual(['quduri-k02-p0001']);
});

test('deleteBookmark removes one by its id', async () => {
  await toggleBookmark(db, mark('quduri-k01-p0003'));
  const [row] = await listBookmarks(db, {});
  await deleteBookmark(db, row!.id);
  expect(await listBookmarks(db, {})).toEqual([]);
});

test('the excerpt is the first 80 letters of the paragraph as the page shows it', () => {
  const long = 'ب'.repeat(100);
  expect(bookmarkExcerpt(`<p>${long}<sup class="footnote-ref">1</sup></p>\n`)).toBe('ب'.repeat(80));
  expect(bookmarkExcerpt('<p>قَالَ &amp; هُوَ</p>')).toBe('قَالَ & هُوَ');
});

test('two taps at the same moment run one after the other (a double tap)', async () => {
  // expo-sqlite's transactions interleave: the second BEGIN failed and its ROLLBACK undid the first.
  const results = await Promise.all([
    toggleBookmark(db, mark('quduri-k01-p0003')),
    toggleBookmark(db, mark('quduri-k01-p0003')),
  ]);
  expect(results).toEqual(['added', 'removed']);
  expect(await listBookmarks(db, {})).toEqual([]);
});
