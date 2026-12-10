import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { type CardReview, listCardReviews, saveCardReview } from '../flashcards';

let db: TestUserDb;
beforeEach(async () => {
  db = await memoryUserDb();
});
afterEach(() => db.close());

const review: CardReview = {
  cardId: 'zakat-flashcard-001',
  chapter: 'zakat',
  step: 1,
  dueDay: '2026-12-13',
  firstDay: '2026-12-10',
  lastDay: '2026-12-10',
};

test('a saved review reads back as it was written', async () => {
  await saveCardReview(db, review, 1765000000000);
  expect(await listCardReviews(db)).toEqual([review]);
});

test('saving the same card again replaces its review', async () => {
  await saveCardReview(db, review, 1765000000000);
  const next = { ...review, step: 2, dueDay: '2026-12-20', lastDay: '2026-12-13' };
  await saveCardReview(db, next, 1765000000001);
  expect(await listCardReviews(db)).toEqual([next]);
});

test('rows another app version wrote with values this one does not know are left out', async () => {
  await saveCardReview(db, review, 1765000000000);
  const insert =
    "INSERT INTO flashcard_reviews VALUES (?, ?, ?, '2026-12-11', '2026-12-10', '2026-12-10', 1)";
  await db.run(insert, ['x-1', 'other', 0]);
  await db.run(insert, ['x-2', 'najasat', -1]);
  expect(await listCardReviews(db)).toEqual([review]);
});
