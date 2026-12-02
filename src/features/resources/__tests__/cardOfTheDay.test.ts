import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';

import { cardOfTheDay, type Deck } from '../cardOfTheDay';

const card = (chapter: FiqhChapter, n: number): FiqhFlashcard => ({
  id: `${chapter}-flashcard-00${n}`,
  number: n,
  topic: { uz: 'Mavzu', tr: 'Konu', ar: 'الموضوع' },
  front: { uz: `${chapter} ${n}`, tr: `${chapter} ${n}`, ar: `${chapter} ${n}` },
  back: { uz: 'orqa', tr: 'arka', ar: 'ظهر' },
  explanation: { uz: 'izoh', tr: 'açıklama', ar: 'شرح' },
});

const DECKS: Deck[] = [
  { chapter: 'zakat', locked: false, cards: [1, 2, 3].map((n) => card('zakat', n)) },
  { chapter: 'najasat', locked: true, cards: [1, 2, 3].map((n) => card('najasat', n)) },
  { chapter: 'fasting', locked: false, cards: [1, 2].map((n) => card('fasting', n)) },
];

describe('cardOfTheDay', () => {
  test('the same card all day long, another one the next day', () => {
    const morning = cardOfTheDay(DECKS, new Date(2026, 11, 2, 0, 5));
    const evening = cardOfTheDay(DECKS, new Date(2026, 11, 2, 23, 55));
    const tomorrow = cardOfTheDay(DECKS, new Date(2026, 11, 3, 9, 0));
    expect(evening).toEqual(morning);
    expect(tomorrow?.card.id).not.toBe(morning?.card.id);
  });

  test('never picks from a locked deck', () => {
    for (let day = 1; day <= 60; day++) {
      expect(cardOfTheDay(DECKS, new Date(2026, 0, day))?.chapter).not.toBe('najasat');
    }
  });

  test('goes through every open card, also for days before 2026', () => {
    const seen = new Set<string>();
    for (let day = 1; day <= 5; day++) {
      const pick = cardOfTheDay(DECKS, new Date(2025, 11, day));
      if (pick) seen.add(pick.card.id);
    }
    expect(seen.size).toBe(5);
  });

  test('nothing to show without open cards', () => {
    expect(cardOfTheDay([DECKS[1]!], new Date(2026, 5, 1))).toBeNull();
    expect(cardOfTheDay([], new Date(2026, 5, 1))).toBeNull();
  });
});
