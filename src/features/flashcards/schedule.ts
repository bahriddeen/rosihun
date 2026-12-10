import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';
import type { CardReview } from '@/db/flashcards';
import { addDays } from '@/db/localDay';
import type { Deck } from '@/features/resources/cardOfTheDay';

/** Days until a card known 1, 2, 3+ times in a row comes back (PLAN.md §8 Q10); "Again" = tomorrow. */
export const KNOW_DAYS = [3, 7, 21] as const;
/** New cards a deck offers each day, so the first day is not the whole deck. */
export const NEW_CARDS_PER_DECK = 10;

export type Answer = 'know' | 'again';

/** The card's place in the schedule after an answer given on `today`. */
export function nextReview(
  previous: CardReview | null,
  card: { id: string; chapter: FiqhChapter },
  answer: Answer,
  today: string,
): CardReview {
  const step = previous?.step ?? 0;
  const know = answer === 'know';
  const days = know ? (KNOW_DAYS[Math.min(step, KNOW_DAYS.length - 1)] ?? 21) : 1;
  return {
    cardId: card.id,
    chapter: card.chapter,
    step: know ? step + 1 : 0,
    dueDay: addDays(today, days),
    firstDay: previous?.firstDay ?? today,
    lastDay: today,
  };
}

export type PlannedCard = { chapter: FiqhChapter; card: FiqhFlashcard };

/** Today's pile: what is still to study (due cards first, then new ones), and how many are done. */
export type TodayPlan = { queue: PlannedCard[]; done: number; total: number };

/**
 * Today's cards from the open decks: those due (oldest first), then each deck's new cards in the
 * content's order, at most NEW_CARDS_PER_DECK a day. Reviews of cards that are not in an open deck
 * (locked, or removed by a content update) are ignored.
 */
export function todayPlan(
  decks: readonly Deck[],
  reviews: readonly CardReview[],
  today: string,
): TodayPlan {
  const byId = new Map(reviews.map((review) => [review.cardId, review]));
  const due: { entry: PlannedCard; dueDay: string }[] = [];
  const fresh: PlannedCard[] = [];
  let done = 0;
  for (const deck of decks) {
    if (deck.locked) continue;
    let startedToday = 0;
    const unseen: PlannedCard[] = [];
    for (const card of deck.cards) {
      const review = byId.get(card.id);
      const entry = { chapter: deck.chapter, card };
      if (!review) unseen.push(entry);
      else {
        if (review.lastDay === today) done += 1;
        else if (review.dueDay <= today) due.push({ entry, dueDay: review.dueDay });
        if (review.firstDay === today) startedToday += 1;
      }
    }
    fresh.push(...unseen.slice(0, Math.max(0, NEW_CARDS_PER_DECK - startedToday)));
  }
  // A stable sort keeps the decks' order among cards due the same day.
  due.sort((a, b) => (a.dueDay < b.dueDay ? -1 : a.dueDay > b.dueDay ? 1 : 0));
  const queue = [...due.map((d) => d.entry), ...fresh];
  return { queue, done, total: done + queue.length };
}

/** Whole days from one local date to a later one (noon to noon, so summer time can't skew it). */
function daysBetween(from: string, to: string): number {
  const noon = (day: string) => {
    const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
    return new Date(year, month - 1, date, 12).getTime();
  };
  return Math.round((noon(to) - noon(from)) / 86_400_000);
}

/**
 * Days until the open decks have a card again, once today's pile is done: 1 when new cards are left,
 * else until the earliest due card. null when the open decks hold no cards.
 */
export function nextCardsIn(
  decks: readonly Deck[],
  reviews: readonly CardReview[],
  today: string,
): number | null {
  const byId = new Map(reviews.map((review) => [review.cardId, review]));
  const tomorrow = addDays(today, 1);
  let next: string | null = null;
  for (const deck of decks) {
    if (deck.locked) continue;
    for (const card of deck.cards) {
      const day = byId.get(card.id)?.dueDay ?? tomorrow;
      if (day > today && (next === null || day < next)) next = day;
    }
  }
  return next === null ? null : daysBetween(today, next);
}
