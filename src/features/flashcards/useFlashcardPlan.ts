import type { FiqhChapter } from '@/content/schema/fiqh';
import { type QueryState, useContentQuery } from '@/content/useContentQuery';
import { type CardReview, listCardReviews } from '@/db/flashcards';
import { useUserQuery } from '@/db/userQuery';
import { canAccess } from '@/features/premium/access';
import { usePremium } from '@/features/premium/usePremium';
import type { Deck } from '@/features/resources/cardOfTheDay';

import { loadDecks } from './decks';
import { type TodayPlan, todayPlan } from './schedule';
import { useToday } from './useToday';

export type FlashcardPlan = {
  decks: Deck[];
  reviews: CardReview[];
  plan: TodayPlan;
  /** The day `plan` is for. */
  today: string;
};

/**
 * The flashcard decks (every one, with `locked` set; one chapter when given), the saved reviews and
 * today's pile from the open decks. Read again when user data changes or the day turns.
 */
export function useFlashcardPlan(chapter?: FiqhChapter): QueryState<FlashcardPlan> {
  const premium = usePremium();
  const today = useToday();
  const content = useContentQuery('flashcard-decks', loadDecks);
  const reviews = useUserQuery('flashcard-reviews', listCardReviews);
  if (content.status === 'error') return content;
  if (reviews.status === 'error') return reviews;
  if (content.status === 'loading' || reviews.status === 'loading') return { status: 'loading' };
  const decks = content.data.decks
    .filter((deck) => !chapter || deck.chapter === chapter)
    .map((deck) => ({
      ...deck,
      locked: !canAccess(content.data.access, { kind: 'fiqh', chapter: deck.chapter }, premium),
    }));
  return {
    status: 'ready',
    data: { decks, reviews: reviews.data, plan: todayPlan(decks, reviews.data, today), today },
  };
}
