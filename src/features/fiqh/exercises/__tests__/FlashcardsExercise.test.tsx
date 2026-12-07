import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import type { FiqhFlashcard } from '@/content/schema/fiqh';
import { clearContentQueryCache } from '@/content/useContentQuery';
import { exerciseResults } from '@/db/stats';
import { isolate } from '@/lib/bidi';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import fastingCards from '../../../../../content/fiqh/fasting/flashcards.json';
import { ExerciseScreen } from '../ExerciseScreen';
import { deckTopics, flashcardDeck } from '../flashcards';
import { FlashcardsExercise } from '../FlashcardsExercise';

const deck = flashcardDeck(fastingCards as FiqhFlashcard[], 'uz');
const progress = (at: number, of: number, known: number) =>
  `${isolate(`${at} / ${of}`)} · ${known} bilaman`;
const open = (userDb?: Awaited<ReturnType<typeof memoryUserDb>>) =>
  renderWithProviders(<FlashcardsExercise chapter="fasting" deck={deck} />, { userDb });

describe('Flashcards (Q12)', () => {
  test('the first card face up; a tap turns it to the answer and back', async () => {
    await open();
    expect(screen.getByText(progress(1, deck.length, 0))).toBeTruthy();
    expect(screen.getByText(deck[0]!.front)).toBeTruthy();
    expect(screen.queryByText(deck[0]!.back)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Javobni köriş uçun bosing' }));
    expect(screen.getByText(deck[0]!.back)).toBeTruthy();
    expect(screen.getByText(deck[0]!.explanation)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Savolga qaytiş uçun bosing' }));
    expect(screen.queryByText(deck[0]!.back)).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('Know counts the card and shows the next; Again sends it to the end', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Bilaman' }));
    expect(screen.getByText(progress(1, deck.length - 1, 1))).toBeTruthy();
    expect(screen.getByText(deck[1]!.front)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Takrorlaş' }));
    expect(screen.getByText(deck[2]!.front)).toBeTruthy();
    expect(screen.getByText(progress(1, deck.length - 1, 1))).toBeTruthy();
  });

  test('a topic chip keeps only its cards; Shuffle keeps the count', async () => {
    await open();
    const topic = deckTopics(deck)[1]!;
    const count = deck.filter((c) => c.topic === topic).length;
    await fireEvent.press(screen.getByRole('radio', { name: topic }));
    expect(screen.getByText(progress(1, count, 0))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Aralaştiriş' }));
    expect(screen.getByText(progress(1, count, 0))).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Hammasi' }));
    expect(screen.getByText(progress(1, deck.length, 0))).toBeTruthy();
  });

  test('every card known: the end, and the count is saved on leaving', async () => {
    const userDb = await memoryUserDb();
    const topic = deckTopics(deck)[0]!;
    const count = deck.filter((c) => c.topic === topic).length;
    const view = await open(userDb);
    await fireEvent.press(screen.getByRole('radio', { name: topic }));
    for (let i = 0; i < count; i++)
      await fireEvent.press(screen.getByRole('button', { name: 'Bilaman' }));
    expect(screen.getByText('Hammasini bilasiz!')).toBeTruthy();
    await view.unmount();
    await waitFor(async () =>
      expect((await exerciseResults(userDb, 'fasting')).get('flashcards')).toEqual({
        best: count,
        last: count,
      }),
    );
  });
});

describe('Flashcards and true / false in the exercise screen', () => {
  const db = fixtureContentDb();
  afterAll(() => db.close());
  beforeEach(() => clearContentQueryCache());
  const routes = { 'fiqh/[chapter]/exercise/[kind]': ExerciseScreen };

  test('the chapter’s cards come from content.db', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/flashcards' });
    expect(await screen.findByText('zakat: old')).toBeTruthy();
  });

  test('true / false opens on its start page', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/truefalse' });
    expect(await screen.findByRole('button', { name: 'Boşlaş' })).toBeTruthy();
  });
});
