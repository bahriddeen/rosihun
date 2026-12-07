import type { Lang } from '@/content/schema/common';
import type { FiqhFlashcard } from '@/content/schema/fiqh';
import { shuffled } from '@/features/practice/practice';

/** A memory card (Q-Karta.dc.html): a question on the front, the answer and its explanation behind. */
export type Flashcard = {
  id: string;
  topic: string;
  front: string;
  back: string;
  explanation: string;
};

/** The chapter's cards in `lang`, in the content's order; only these topics when given. */
export function flashcardDeck(
  cards: readonly FiqhFlashcard[],
  lang: Lang,
  topics?: readonly string[],
): Flashcard[] {
  return cards
    .map((card) => ({
      id: card.id,
      topic: card.topic[lang],
      front: card.front[lang],
      back: card.back[lang],
      explanation: card.explanation[lang],
    }))
    .filter((card) => !topics || topics.includes(card.topic));
}

/** The deck's topics, in the order they first appear. */
export function deckTopics(deck: readonly Flashcard[]): string[] {
  return [...new Set(deck.map((card) => card.topic))];
}

/**
 * The pile still to learn (card IDs in order), the card on show and whether it is turned over.
 * Know takes a card out and counts it; Again moves it to the end (the client's buttons).
 */
export type CardsState = { order: string[]; index: number; flipped: boolean; known: number };

export function startCards(deck: readonly Flashcard[]): CardsState {
  return { order: deck.map((card) => card.id), index: 0, flipped: false, known: 0 };
}

export function currentCard(state: CardsState, deck: readonly Flashcard[]): Flashcard | null {
  const id = state.order[state.index];
  return deck.find((card) => card.id === id) ?? null;
}

export function know(state: CardsState): CardsState {
  if (state.order.length === 0) return state;
  const order = state.order.filter((_, i) => i !== state.index);
  return {
    order,
    index: Math.min(state.index, Math.max(0, order.length - 1)),
    flipped: false,
    known: state.known + 1,
  };
}

export function again(state: CardsState): CardsState {
  const id = state.order[state.index];
  if (id === undefined) return state;
  const order = [...state.order.filter((_, i) => i !== state.index), id];
  return { ...state, order, flipped: false };
}

export function move(state: CardsState, step: number): CardsState {
  const index = Math.max(0, Math.min(state.order.length - 1, state.index + step));
  return { ...state, index, flipped: false };
}

export function shuffleCards(state: CardsState, rng: () => number): CardsState {
  return { ...state, order: shuffled(state.order, rng), index: 0, flipped: false };
}
