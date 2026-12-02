import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';

/** A chapter's flashcards, and whether the reader may open them. */
export type Deck = { chapter: FiqhChapter; locked: boolean; cards: readonly FiqhFlashcard[] };

const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST_DAY = Date.UTC(2026, 0, 1);

/** Days since 1 Jan 2026 on the phone's calendar (negative before it). */
function dayNumber(date: Date): number {
  return Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / DAY_MS,
  );
}

/**
 * Resources' "card of the day": one flashcard from the open decks, the same all day, the next one the
 * next day (going through every open card in turn). Null when no deck is open.
 */
export function cardOfTheDay(
  decks: readonly Deck[],
  date: Date,
): { chapter: FiqhChapter; card: FiqhFlashcard } | null {
  const cards = decks
    .filter((deck) => !deck.locked)
    .flatMap((deck) => deck.cards.map((card) => ({ chapter: deck.chapter, card })));
  if (cards.length === 0) return null;
  const index = ((dayNumber(date) % cards.length) + cards.length) % cards.length;
  return cards[index] ?? null;
}
