import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import {
  addHighlight,
  deleteHighlight,
  highlightsForChapter,
  listHighlights,
  updateHighlight,
} from '../highlights';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const anchor = (paragraphId: string, quote = 'غَسْلُ') => ({
  startParagraphId: paragraphId,
  startOffset: 2,
  endParagraphId: paragraphId,
  endOffset: 8,
  quote,
  prefix: 'قَبْل',
  suffix: 'بَعْد',
});
const add = (
  paragraphId: string,
  chapterId = 'quduri-k01-1',
  now = 1000,
  color: 0 | 1 | 2 | 3 = 0,
) => addHighlight(db, { bookId: 'quduri', chapterId, anchor: anchor(paragraphId), color }, now);

test('a highlight is saved with its anchor and colour, and listed for its chapter', async () => {
  const id = await add('quduri-k01-p0003', 'quduri-k01-1', 1000, 2);
  const [row] = await highlightsForChapter(db, 'quduri-k01-1', []);
  expect(row).toEqual({
    id,
    bookId: 'quduri',
    chapterId: 'quduri-k01-1',
    anchor: anchor('quduri-k01-p0003'),
    color: 2,
    note: null,
    orphaned: false,
    createdAt: 1000,
    updatedAt: 1000,
  });
});

test('changing the colour, the note or the anchor keeps the same row', async () => {
  const id = await add('quduri-k01-p0003');
  await updateHighlight(db, id, { color: 3, note: 'muhim' }, 2000);
  await updateHighlight(db, id, { anchor: anchor('quduri-k01-p0002'), orphaned: true }, 3000);
  const [row] = await listHighlights(db, {});
  expect(row).toMatchObject({
    id,
    color: 3,
    note: 'muhim',
    orphaned: true,
    anchor: anchor('quduri-k01-p0002'),
    updatedAt: 3000,
  });
  await updateHighlight(db, id, { note: null });
  expect((await listHighlights(db, {}))[0]?.note).toBeNull();
});

test('a paragraph moved into this chapter by a content update brings its highlight along', async () => {
  await add('quduri-k01-p0009', 'quduri-k01-1');
  // After the update p0009 is in quduri-k02-1: the highlight still says quduri-k01-1.
  const found = await highlightsForChapter(db, 'quduri-k02-1', ['quduri-k01-p0009']);
  expect(found.map((h) => h.anchor.startParagraphId)).toEqual(['quduri-k01-p0009']);
  expect(await highlightsForChapter(db, 'quduri-k02-1', [])).toEqual([]);
});

test('deleting removes it; the list is newest first and can be narrowed to a book', async () => {
  const first = await add('quduri-k01-p0001', 'quduri-k01-1', 1000);
  await add('quduri-k01-p0002', 'quduri-k01-1', 2000);
  await addHighlight(
    db,
    {
      bookId: 'jawhara',
      chapterId: 'jawhara-k01-1',
      anchor: anchor('jawhara-k01-p0001'),
      color: 1,
    },
    3000,
  );
  expect((await listHighlights(db, {})).map((h) => h.createdAt)).toEqual([3000, 2000, 1000]);
  expect((await listHighlights(db, { bookId: 'quduri' })).map((h) => h.createdAt)).toEqual([
    2000, 1000,
  ]);
  await deleteHighlight(db, first);
  expect((await listHighlights(db, { bookId: 'quduri' })).map((h) => h.createdAt)).toEqual([2000]);
});
