import type { FiqhFlashcard } from '@/content/schema/fiqh';

import fastingCards from '../../../../../content/fiqh/fasting/flashcards.json';
import { createRng } from '../../rng';
import {
  again,
  type CardsState,
  currentCard,
  deckTopics,
  flashcardDeck,
  know,
  shuffleCards,
  startCards,
} from '../flashcards';

const cards: FiqhFlashcard[] = fastingCards;

describe('flashcardDeck', () => {
  test('every card in the chosen language; topics in the content’s order', () => {
    const deck = flashcardDeck(cards, 'uz');
    expect(deck).toHaveLength(cards.length);
    expect(deck[0]).toMatchObject({
      id: cards[0]!.id,
      front: cards[0]!.front.uz,
      back: cards[0]!.back.uz,
    });
    const topics = deckTopics(deck);
    expect(topics.length).toBe(6);
    expect(new Set(deck.map((c) => c.topic)).size).toBe(6);
  });

  test('a topic filter keeps only its cards', () => {
    const deck = flashcardDeck(cards, 'tr');
    const [first] = deckTopics(deck);
    const only = flashcardDeck(cards, 'tr', [first!]);
    expect(only.length).toBeGreaterThan(0);
    expect(only.every((c) => c.topic === first)).toBe(true);
  });
});

describe('cards state', () => {
  const deck = flashcardDeck(cards, 'uz').slice(0, 4);
  const ids = (state: CardsState) => state.order;

  test('Again moves the card to the end, face down', () => {
    let state = startCards(deck);
    const first = currentCard(state, deck)!.id;
    state = { ...state, flipped: true };
    state = again(state);
    expect(ids(state).at(-1)).toBe(first);
    expect(state.flipped).toBe(false);
    expect(ids(state)).toHaveLength(4);
  });

  test('Know counts the card and takes it out of the pile', () => {
    let state = startCards(deck);
    state = know(state);
    expect(state.known).toBe(1);
    expect(ids(state)).toHaveLength(3);
    for (let i = 0; i < 3; i++) state = know(state);
    expect(state.known).toBe(4);
    expect(currentCard(state, deck)).toBeNull();
  });

  test('Shuffle keeps every card that is left', () => {
    let state = know(startCards(deck));
    state = shuffleCards(state, createRng(5));
    expect([...ids(state)].sort()).toEqual(
      deck
        .slice(1)
        .map((c) => c.id)
        .sort(),
    );
    expect(state.index).toBe(0);
  });
});
