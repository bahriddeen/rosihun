import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';
import type { CardReview } from '@/db/flashcards';
import { addDays } from '@/db/localDay';
import type { Deck } from '@/features/resources/cardOfTheDay';

import { type Answer, nextCardsIn, nextReview, todayPlan } from '../schedule';

const loc = (text: string) => ({ uz: text, tr: text, ar: text });
const card = (id: string): FiqhFlashcard => ({
  id,
  number: 1,
  topic: loc('Mavzu'),
  front: loc(`${id} front`),
  back: loc(`${id} back`),
  explanation: loc(''),
});
const deck = (chapter: FiqhChapter, count: number, locked = false): Deck => ({
  chapter,
  locked,
  cards: Array.from({ length: count }, (_, i) =>
    card(`${chapter}-${String(i + 1).padStart(2, '0')}`),
  ),
});

const zakat = deck('zakat', 42);
const najasat = deck('najasat', 29);
const DAY1 = '2026-12-10';

/** Answers the cards (by id) on `today` and returns the saved reviews after it. */
function study(
  reviews: CardReview[],
  answers: Record<string, Answer>,
  today: string,
): CardReview[] {
  const byId = new Map(reviews.map((review) => [review.cardId, review]));
  for (const [id, answer] of Object.entries(answers)) {
    const chapter = id.split('-')[0] as FiqhChapter;
    byId.set(id, nextReview(byId.get(id) ?? null, { id, chapter }, answer, today));
  }
  return [...byId.values()];
}
const ids = (plan: ReturnType<typeof todayPlan>) => plan.queue.map((entry) => entry.card.id);

describe('nextReview', () => {
  test('Know moves a card to 3, then 7, then 21 days, and stays at 21', () => {
    const card1 = { id: 'zakat-01', chapter: 'zakat' as const };
    const first = nextReview(null, card1, 'know', DAY1);
    expect(first).toEqual({
      cardId: 'zakat-01',
      chapter: 'zakat',
      step: 1,
      dueDay: '2026-12-13',
      firstDay: DAY1,
      lastDay: DAY1,
    });
    const second = nextReview(first, card1, 'know', '2026-12-13');
    expect([second.step, second.dueDay]).toEqual([2, '2026-12-20']);
    const third = nextReview(second, card1, 'know', '2026-12-20');
    expect([third.step, third.dueDay]).toEqual([3, '2027-01-10']);
    const fourth = nextReview(third, card1, 'know', '2027-01-10');
    expect([fourth.step, fourth.dueDay]).toEqual([4, '2027-01-31']);
    expect(fourth.firstDay).toBe(DAY1);
  });

  test('Again brings the card back tomorrow and starts it over', () => {
    const card1 = { id: 'zakat-01', chapter: 'zakat' as const };
    const known = nextReview(
      {
        cardId: 'zakat-01',
        chapter: 'zakat',
        step: 3,
        dueDay: DAY1,
        firstDay: '2026-11-01',
        lastDay: '2026-11-19',
      },
      card1,
      'again',
      DAY1,
    );
    expect(known).toEqual({
      cardId: 'zakat-01',
      chapter: 'zakat',
      step: 0,
      dueDay: '2026-12-11',
      firstDay: '2026-11-01',
      lastDay: DAY1,
    });
  });

  test('due days are right across a month end and a daylight-saving change', () => {
    // Jest runs in Europe/Berlin (jest.config.js): summer time starts on 29 Mar and ends on 25 Oct 2026.
    expect(new Date(2026, 2, 28, 12).getTimezoneOffset()).not.toBe(
      new Date(2026, 2, 30, 12).getTimezoneOffset(),
    );
    const card1 = { id: 'zakat-01', chapter: 'zakat' as const };
    expect(nextReview(null, card1, 'know', '2026-03-28').dueDay).toBe('2026-03-31');
    expect(nextReview(null, card1, 'again', '2026-10-24').dueDay).toBe('2026-10-25');
    expect(nextReview(null, card1, 'know', '2026-12-30').dueDay).toBe('2027-01-02');
  });
});

describe('todayPlan', () => {
  test('a first day offers 10 new cards per open deck, in the content order', () => {
    const plan = todayPlan([zakat], [], DAY1);
    expect(plan.queue).toHaveLength(10);
    expect(ids(plan)[0]).toBe('zakat-01');
    expect(ids(plan)[9]).toBe('zakat-10');
    expect([plan.done, plan.total]).toEqual([0, 10]);
  });

  test('"Review N today" counts right over several days', () => {
    // Day 1: the 10 new cards; 7 known, 3 again.
    const day1 = todayPlan([zakat], [], DAY1);
    const answers1: Record<string, Answer> = {};
    ids(day1).forEach((id, i) => (answers1[id] = i < 7 ? 'know' : 'again'));
    let reviews = study([], answers1, DAY1);
    expect(todayPlan([zakat], reviews, DAY1)).toMatchObject({ done: 10, total: 10 });
    expect(todayPlan([zakat], reviews, DAY1).queue).toHaveLength(0);

    // Day 2: the 3 "again" cards come back first, then 10 new ones.
    const day2 = addDays(DAY1, 1);
    const plan2 = todayPlan([zakat], reviews, day2);
    expect(plan2.queue).toHaveLength(13);
    expect(plan2.done).toBe(0);
    expect(ids(plan2).slice(0, 3)).toEqual(['zakat-08', 'zakat-09', 'zakat-10']);
    expect(ids(plan2)[3]).toBe('zakat-11');

    // Half way through day 2: 5 studied (all known), 8 left.
    const answers2: Record<string, Answer> = {};
    ids(plan2)
      .slice(0, 5)
      .forEach((id) => (answers2[id] = 'know'));
    reviews = study(reviews, answers2, day2);
    expect(todayPlan([zakat], reviews, day2)).toMatchObject({ done: 5, total: 13 });

    // Day 4 (days 2's rest and 3 skipped): the 7 cards known on day 1 are due (3 days), the 2 new
    // cards studied on day 2 are not yet (due day 5), the rest of day 2's pile is still waiting.
    const day4 = addDays(DAY1, 3);
    const plan4 = todayPlan([zakat], reviews, day4);
    const due = ids(plan4).filter((id) => reviews.some((review) => review.cardId === id));
    expect(due).toEqual([
      'zakat-01',
      'zakat-02',
      'zakat-03',
      'zakat-04',
      'zakat-05',
      'zakat-06',
      'zakat-07',
    ]);
    expect(plan4.queue).toHaveLength(7 + 10);
    expect(ids(plan4)).not.toContain('zakat-11');
    expect(ids(plan4)).toContain('zakat-13');
  });

  test('when every card is learnt and none is due, nothing is left today', () => {
    const answers: Record<string, Answer> = {};
    zakat.cards.forEach((c) => (answers[c.id] = 'know'));
    const reviews = study([], answers, DAY1);
    expect(todayPlan([zakat], reviews, addDays(DAY1, 1))).toEqual({ queue: [], done: 0, total: 0 });
  });

  test('new cards already started today count against the day’s 10', () => {
    const reviews = study([], { 'zakat-01': 'know', 'zakat-02': 'again' }, DAY1);
    const plan = todayPlan([zakat], reviews, DAY1);
    expect(plan.queue).toHaveLength(8);
    expect([plan.done, plan.total]).toEqual([2, 10]);
  });

  test('a locked deck adds nothing, and its saved reviews are not counted', () => {
    const reviews = study([], { 'najasat-01': 'again' }, DAY1);
    const plan = todayPlan([zakat, deck('najasat', 29, true)], reviews, addDays(DAY1, 1));
    expect(ids(plan).every((id) => id.startsWith('zakat'))).toBe(true);
    expect(todayPlan([zakat, deck('najasat', 29, true)], reviews, DAY1).done).toBe(0);
  });

  test('saved reviews of cards no longer in the content are ignored', () => {
    const reviews = study([], { 'zakat-99': 'again', 'zakat-01': 'know' }, DAY1);
    expect(todayPlan([zakat], reviews, DAY1).done).toBe(1);
    expect(ids(todayPlan([zakat], reviews, addDays(DAY1, 1)))).not.toContain('zakat-99');
  });

  test('the decks’ own plans add up to the plan of all of them', () => {
    const reviews = study([], { 'zakat-01': 'again', 'najasat-01': 'again' }, DAY1);
    const day2 = addDays(DAY1, 1);
    const both = todayPlan([zakat, najasat], reviews, day2);
    expect(both.queue).toHaveLength(
      todayPlan([zakat], reviews, day2).queue.length +
        todayPlan([najasat], reviews, day2).queue.length,
    );
    expect(both.queue).toHaveLength(22);
    // Due cards from every deck come before the new ones.
    expect(ids(both).slice(0, 2)).toEqual(['zakat-01', 'najasat-01']);
  });
});

describe('nextCardsIn', () => {
  const small = deck('zakat', 2);
  const known = (id: string, dueDay: string): CardReview => ({
    cardId: id,
    chapter: 'zakat',
    step: 1,
    dueDay,
    firstDay: DAY1,
    lastDay: DAY1,
  });

  test('new cards left (today’s 10 are taken): tomorrow', () => {
    expect(nextCardsIn([zakat], study([], {}, DAY1), DAY1)).toBe(1);
  });

  test('every card learned: the days until the first one is due', () => {
    const reviews = [known('zakat-01', addDays(DAY1, 7)), known('zakat-02', addDays(DAY1, 3))];
    expect(nextCardsIn([small], reviews, DAY1)).toBe(3);
  });

  test('across a daylight-saving change and a month end', () => {
    const reviews = [known('zakat-01', '2026-03-31'), known('zakat-02', '2026-04-20')];
    expect(nextCardsIn([small], reviews, '2026-03-28')).toBe(3);
  });

  test('a locked deck is left out; no open cards at all: null', () => {
    expect(nextCardsIn([deck('najasat', 5, true)], [], DAY1)).toBeNull();
    expect(nextCardsIn([], [], DAY1)).toBeNull();
  });
});
