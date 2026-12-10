import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { saveCardReview } from '@/db/flashcards';
import { addDays, localDay } from '@/db/localDay';
import { isolate } from '@/lib/bidi';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { ResourcesScreen } from '../ResourcesScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  resources: ResourcesScreen,
  paywall: () => null,
  search: () => null,
  'fiqh/[chapter]/tables': () => null,
  flashcards: () => null,
};
const open = (userDb?: TestUserDb) => renderRoutes(routes, { db, userDb, initialUrl: '/resources' });

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

describe('ResourcesScreen', () => {
  test('three flashcard decks and three chapters of tables', async () => {
    await open();
    expect(await screen.findByText('Kartoçka töplamlari')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /kartoçkalari/ })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /jadvallari/ })).toHaveLength(3);
    expectEveryPressableLabelled(screen);
  });

  test('the card pile’s word keeps its size with large text (it sits in a fixed box)', async () => {
    await open();
    expect((await screen.findByText('عِلْمٌ', { includeHiddenElements: true })).props
        .maxFontSizeMultiplier).toBe(1);
  });

  test('the card of the day comes from a free deck', async () => {
    await open();
    expect(await screen.findByText('Kun kartoçkasi')).toBeTruthy();
    expect(screen.getByText('zakat: old')).toBeTruthy();
    expect(screen.queryByText('najasat: old')).toBeNull();
  });

  test('Zakat tables open; a Premium chapter opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Zakot bobi jadvallari/ }));
    expect(screen).toHavePathname('/fiqh/zakat/tables');
  });

  test('a Premium chapter opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Najosatlar bobi jadvallari/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
  });

  test('today’s cards: how many, how far, and Start opens the review', async () => {
    await open();
    expect(await screen.findByText('Bugun 1 ta kartoçkani takrorlang')).toBeTruthy();
    expect(screen.getByText(isolate('0 / 1'))).toBeTruthy();
    expect(screen.queryByText('Takrorlaş 5-bosqiçda qöşiladi')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /Bugun 1 ta kartoçkani takrorlang, Boşlaş/ }));
    expect(screen).toHavePathname('/flashcards');
  });

  test('when today’s cards are done the card says so and offers nothing to start', async () => {
    const userDb = await memoryUserDb();
    const today = localDay(Date.now());
    await saveCardReview(
      userDb,
      {
        cardId: 'zakat-flashcard-001',
        chapter: 'zakat',
        step: 1,
        dueDay: addDays(today, 3),
        firstDay: today,
        lastDay: today,
      },
      Date.now(),
    );
    await open(userDb);
    expect(await screen.findByText('Bugungi kartoçkalar takrorlandi')).toBeTruthy();
    expect(screen.getByText(isolate('1 / 1'))).toBeTruthy();
    // The only free card is next due in 3 days, not tomorrow.
    expect(screen.getByText('Keyingi kartoçkalar 3 kundan keyin keladi.')).toBeTruthy();
    expect(screen.queryByText('Keyingilari ertaga keladi.')).toBeNull();
    expect(screen.queryByText('Boşlaş')).toBeNull();
    expect(screen.queryByText('Davom etiş')).toBeNull();
    userDb.close();
  });

  test('a deck row shows today’s count and opens that chapter’s review', async () => {
    await open();
    const zakat = await screen.findByRole('button', { name: /^Zakot bobi kartoçkalari/ });
    expect(screen.getByText('1 ta kartoçka · bugun 1 ta')).toBeTruthy();
    // A screen reader reads the label instead of the row's text, so the label carries the counts.
    expect(
      screen.getByRole('button', { name: 'Zakot bobi kartoçkalari, Bepul, 1 ta kartoçka · bugun 1 ta' }),
    ).toBe(zakat);
    expect(screen.getByRole('button', { name: /^Zakot bobi jadvallari, Bepul, \d+ ta jadval$/ })).toBeTruthy();
    await fireEvent.press(zakat);
    expect(screen).toHavePathname('/flashcards');
    expect(screen).toHaveSearchParams({ chapter: 'zakat' });
  });

  test('a Premium deck row opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Najosatlar bobi kartoçkalari/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
  });
});
