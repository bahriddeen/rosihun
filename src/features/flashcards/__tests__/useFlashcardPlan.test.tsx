import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { saveCardReview } from '@/db/flashcards';
import { localDay } from '@/db/localDay';
import { useDevPremium } from '@/stores/devPremium';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { Databases } from '@/test-utils/render';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { useFlashcardPlan } from '../useFlashcardPlan';

const db = fixtureContentDb();
afterAll(() => db.close());
let userDb: TestUserDb;
beforeEach(async () => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  userDb = await memoryUserDb();
});
afterEach(() => userDb.close());

const wrapper = ({ children }: { children: ReactNode }) => (
  <Databases db={db} userDb={userDb}>
    {children}
  </Databases>
);
const ready = async (chapter?: 'zakat' | 'najasat') => {
  const { result } = await renderHook(() => useFlashcardPlan(chapter), { wrapper });
  await waitFor(() => expect(result.current.status).toBe('ready'));
  if (result.current.status !== 'ready') throw new Error('not ready');
  return result.current.data;
};

test('free: every deck is listed, only Zakat’s card is in today’s pile', async () => {
  const data = await ready();
  expect(data.decks.map((deck) => [deck.chapter, deck.locked])).toEqual([
    ['zakat', false],
    ['fasting', true],
    ['najasat', true],
  ]);
  expect(data.plan.queue.map((entry) => entry.card.id)).toEqual(['zakat-flashcard-001']);
});

test('with Premium every deck’s card is in the pile', async () => {
  useDevPremium.setState({ enabled: true });
  const data = await ready();
  expect(data.plan.queue).toHaveLength(3);
});

test('a Premium deck studied before is not counted once Premium is off', async () => {
  const today = localDay(Date.now());
  await saveCardReview(
    userDb,
    {
      cardId: 'najasat-flashcard-001',
      chapter: 'najasat',
      step: 0,
      dueDay: today,
      firstDay: '2026-01-01',
      lastDay: '2026-01-01',
    },
    Date.now(),
  );
  const data = await ready();
  expect(data.plan.queue.map((entry) => entry.chapter)).toEqual(['zakat']);
  expect(data.reviews).toHaveLength(1);
});

test('one chapter only', async () => {
  const data = await ready('najasat');
  expect(data.decks.map((deck) => deck.chapter)).toEqual(['najasat']);
  expect(data.plan.queue).toHaveLength(0);
});
