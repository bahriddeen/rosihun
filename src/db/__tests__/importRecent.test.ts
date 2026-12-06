import { storage } from '@/lib/storage/mmkv';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { IMPORTED_FLAG, importRecentOnce, RECENT_KEY } from '../importRecent';
import { getPosition, lastRead, savePosition } from '../progress';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
  storage.clearAll();
});
afterEach(() => db.close());

/** What the Phase 2 store (zustand persist, version 1) left in MMKV. */
const OLD = JSON.stringify({
  state: {
    last: { bookId: 'quduri', chapterId: 'quduri-k03-1' },
    byBook: { quduri: 'quduri-k03-1', jawhara: 'jawhara-k02-1', nonsense: 'x' },
  },
  version: 1,
});

test('the old "last chapters" become reading positions, the last one newest', async () => {
  storage.set(RECENT_KEY, OLD);
  await importRecentOnce(db, 5000);
  expect(await lastRead(db)).toMatchObject({ bookId: 'quduri', chapterId: 'quduri-k03-1' });
  expect(await getPosition(db, 'jawhara-k02-1')).toMatchObject({ progress: 0, maxProgress: 0 });
  expect(await getPosition(db, 'x')).toBeNull();
  expect(storage.getBoolean(IMPORTED_FLAG)).toBe(true);
});

test('runs only once, and never overwrites real positions', async () => {
  storage.set(RECENT_KEY, OLD);
  await savePosition(
    db,
    {
      bookId: 'quduri',
      chapterId: 'quduri-k03-1',
      paragraphId: 'quduri-k03-p0009',
      offset: 0.5,
      progress: 0.7,
    },
    9000,
  );
  await importRecentOnce(db, 5000);
  expect(await getPosition(db, 'quduri-k03-1')).toMatchObject({
    paragraphId: 'quduri-k03-p0009',
    maxProgress: 0.7,
  });
  await db.run('DELETE FROM chapter_progress', []);
  await importRecentOnce(db, 6000);
  expect(await lastRead(db)).toBeNull();
});

test('nothing stored (a new install, or damaged data) imports nothing and still sets the flag', async () => {
  storage.set(RECENT_KEY, '{not json');
  await importRecentOnce(db, 5000);
  expect(await lastRead(db)).toBeNull();
  expect(storage.getBoolean(IMPORTED_FLAG)).toBe(true);
});
