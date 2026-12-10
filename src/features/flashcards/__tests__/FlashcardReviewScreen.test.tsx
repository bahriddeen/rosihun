import { act, fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { listCardReviews } from '@/db/flashcards';
import { addDays, localDay } from '@/db/localDay';
import * as userQuery from '@/db/userQuery';
import { isolate } from '@/lib/bidi';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { FlashcardReviewScreen } from '../FlashcardReviewScreen';
import * as analytics from '@/lib/analytics/analytics';

const db = fixtureContentDb();
afterAll(() => db.close());
let userDb: TestUserDb;
beforeEach(async () => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  userDb = await memoryUserDb();
});
afterEach(() => userDb.close());

const routes = {
  flashcards: FlashcardReviewScreen,
  resources: () => null,
  paywall: () => null,
  'fiqh/[chapter]/exercise/[kind]': () => null,
};
const open = (url = '/flashcards', language: 'uz' | 'tr' | 'ar' = 'uz', user = userDb) =>
  renderRoutes(routes, { db, userDb: user, initialUrl: url, language });
const progress = (done: number, total: number) => `${isolate(`${done} / ${total}`)} takrorlandi`;
// renderRoutes (expo-router's renderRouter) turns on Jest's fake clock: time moves only when told.
const later = (ms: number) => jest.setSystemTime(Date.now() + ms);

describe('FlashcardReviewScreen', () => {
  test('today’s first card face up; a tap shows its answer', async () => {
    await open();
    expect(await screen.findByText('zakat: old')).toBeTruthy();
    expect(screen.getByText(progress(0, 1))).toBeTruthy();
    expect(screen.queryByText('Orqa')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Javobni köriş uçun bosing' }));
    expect(screen.getByText('Orqa')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Know saves the card for 3 days later; then today’s cards are done', async () => {
    const track = jest.spyOn(analytics, 'track');
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    expect(await screen.findByText('Bugungi kartoçkalar tugadi')).toBeTruthy();
    expect(screen.getByText('Keyingi kartoçkalar 3 kundan keyin keladi.')).toBeTruthy();
    const today = localDay(Date.now());
    expect(await listCardReviews(userDb)).toEqual([
      {
        cardId: 'zakat-flashcard-001',
        chapter: 'zakat',
        step: 1,
        dueDay: addDays(today, 3),
        firstDay: today,
        lastDay: today,
      },
    ]);
    // One event per sitting, sent when the screen closes.
    expect(track).not.toHaveBeenCalled();
    await screen.unmount();
    expect(track.mock.calls).toEqual([['flashcards_reviewed', { know: 1, again: 0 }]]);
  });

  test('Again saves the card for tomorrow', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Takrorlaş' }));
    expect(await screen.findByText('Bugungi kartoçkalar tugadi')).toBeTruthy();
    const [review] = await listCardReviews(userDb);
    expect([review?.step, review?.dueDay]).toEqual([0, addDays(localDay(Date.now()), 1)]);
    expect(screen.getByText('Yangi va takrorlanadigan kartoçkalar ertaga keladi.')).toBeTruthy();
  });

  test('a double tap on Know answers one card, not two', async () => {
    useDevPremium.setState({ enabled: true });
    // The first save waits until released, so the second tap lands while it is still running.
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const slow: TestUserDb = {
      ...userDb,
      run: async (sql, params) => {
        await gate;
        await userDb.run(sql, params);
      },
    };
    await open('/flashcards', 'uz', slow);
    const know = await screen.findByRole('button', { name: 'Bilaman' });
    await fireEvent.press(know);
    await fireEvent.press(know);
    await act(async () => release());
    expect(await screen.findByText('fasting: old')).toBeTruthy();
    expect(screen.getByText(progress(1, 3))).toBeTruthy();
    expect(await listCardReviews(userDb)).toHaveLength(1);
  });

  test('a double tap whose second touch comes after the save does not answer the next card', async () => {
    useDevPremium.setState({ enabled: true });
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    expect(await screen.findByText('fasting: old')).toBeTruthy();
    later(150); // the second touch of a double tap
    await fireEvent.press(screen.getByRole('button', { name: 'Bilaman' }));
    expect(screen.getByText('fasting: old')).toBeTruthy();
    expect(await listCardReviews(userDb)).toHaveLength(1);
    later(500); // a deliberate answer
    await fireEvent.press(screen.getByRole('button', { name: 'Bilaman' }));
    expect(await screen.findByText(progress(2, 3))).toBeTruthy();
    expect(await listCardReviews(userDb)).toHaveLength(2);
  });

  test('answers are announced and counted once, when the screen closes', async () => {
    const notify = jest.spyOn(userQuery, 'notifyUserDataChanged');
    const track = jest.spyOn(analytics, 'track');
    useDevPremium.setState({ enabled: true });
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    later(1000);
    await fireEvent.press(await screen.findByRole('button', { name: 'Takrorlaş' }));
    expect(notify).not.toHaveBeenCalled();
    await screen.unmount();
    expect(notify).toHaveBeenCalledTimes(1);
    expect(track.mock.calls).toEqual([['flashcards_reviewed', { know: 1, again: 1 }]]);
    expect(await listCardReviews(userDb)).toHaveLength(2);
  });

  test('leaving while the first save still runs: announced and counted once it is saved', async () => {
    const notify = jest.spyOn(userQuery, 'notifyUserDataChanged');
    const track = jest.spyOn(analytics, 'track');
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const slow: TestUserDb = {
      ...userDb,
      run: async (sql, params) => {
        await gate;
        await userDb.run(sql, params);
      },
    };
    await open('/flashcards', 'uz', slow);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    await screen.unmount();
    expect(notify).not.toHaveBeenCalled();
    await act(async () => release());
    expect(notify).toHaveBeenCalledTimes(1);
    expect(track.mock.calls).toEqual([['flashcards_reviewed', { know: 1, again: 0 }]]);
    expect(await listCardReviews(userDb)).toHaveLength(1);
  });

  test('nothing answered: no announcement and no event', async () => {
    const notify = jest.spyOn(userQuery, 'notifyUserDataChanged');
    const track = jest.spyOn(analytics, 'track');
    await open();
    await screen.findByText('zakat: old');
    await screen.unmount();
    expect(notify).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  test('left open past midnight: today’s pile, without the card known yesterday', async () => {
    useDevPremium.setState({ enabled: true });
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    expect(await screen.findByText(progress(1, 3))).toBeTruthy();
    // A day later (the midnight timer fires on the way): yesterday's known card is due in 2 days.
    await act(() => jest.advanceTimersByTime(24 * 60 * 60 * 1000));
    expect(await screen.findByText(progress(0, 2))).toBeTruthy();
    expect(screen.getByText('fasting: old')).toBeTruthy();
  });

  test('a failed save says so and keeps the card', async () => {
    const failing: TestUserDb = {
      ...userDb,
      run: async () => {
        throw new Error('disk full');
      },
    };
    await open('/flashcards', 'uz', failing);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    expect(await screen.findByText('Saqlab bölmadi. Qayta urinib köring.')).toBeTruthy();
    expect(screen.getByText('zakat: old')).toBeTruthy();
  });

  test('one chapter: when its cards are done, practise all of them', async () => {
    await open('/flashcards?chapter=zakat');
    expect(await screen.findByText('Zakot bobi')).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: 'Bilaman' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Barça kartoçkalarni maşq qiliş' }),
    );
    expect(screen).toHavePathname('/fiqh/zakat/exercise/flashcards');
  });

  test('a Premium chapter is locked; an unknown one is not found', async () => {
    await open('/flashcards?chapter=najasat');
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    await screen.unmount();
    await open('/flashcards?chapter=nope');
    expect(await screen.findByText('Bob topilmadi')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Orqaga' })).toHaveLength(2);
  });

  test('Turkish and Arabic show the card in their language', async () => {
    await open('/flashcards', 'tr');
    expect(await screen.findByText('zakat: ön')).toBeTruthy();
    await screen.unmount();
    await open('/flashcards', 'ar');
    expect(await screen.findByText('وجه zakat')).toBeTruthy();
  });
});
