import type { FiqhTrueFalse } from '@/content/schema/fiqh';

import zakatBank from '../../../../../content/fiqh/zakat/truefalse.json';
import { plainText } from '../../richText';
import { createRng } from '../../rng';
import {
  answerRound,
  PENALTY_MS,
  ROUND_MS,
  startRound,
  tickRound,
  timeLeft,
  type TrueFalseItem,
  trueFalseItem,
} from '../trueFalse';

const bank: FiqhTrueFalse[] = zakatBank;
const item = (id: string, isTrue = true): TrueFalseItem => ({
  id,
  topic: 'Tuya',
  icon: '🐪',
  question: [{ text: `Savol ${id}` }],
  proposed: [{ text: 'Javob' }],
  isTrue,
  right: [{ text: 'Töğri javob' }],
  explanation: [{ text: 'Izoh' }],
});

describe('trueFalseItem', () => {
  test('both true and false items over 20 draws, never an empty proposed answer', () => {
    const rng = createRng(4);
    const items = Array.from({ length: 20 }, () => trueFalseItem('zakat', 'uz', rng, bank));
    expect(items.some((i) => i.isTrue)).toBe(true);
    expect(items.some((i) => !i.isTrue)).toBe(true);
    for (const i of items) {
      expect(plainText(i.proposed).trim().length).toBeGreaterThan(0);
      expect(plainText(i.question).trim().length).toBeGreaterThan(0);
      if (i.isTrue) expect(plainText(i.proposed)).toBe(plainText(i.right));
      else expect(plainText(i.proposed)).not.toBe(plainText(i.right));
    }
  });

  test('about one item in three comes from the written true / false list', () => {
    const rng = createRng(7);
    const ids = Array.from({ length: 60 }, () => trueFalseItem('zakat', 'uz', rng, bank).id);
    const fromBank = ids.filter((id) => id.startsWith('zakat-truefalse-')).length;
    expect(fromBank).toBeGreaterThan(8);
    expect(fromBank).toBeLessThan(35);
  });

  test('Fasting has no written list: every item is made from its questions', () => {
    const rng = createRng(2);
    for (let i = 0; i < 30; i++)
      expect(trueFalseItem('fasting', 'uz', rng, []).id).not.toMatch(/truefalse/);
  });

  test('Arabic and Turkish items are made too', () => {
    for (const lang of ['ar', 'tr'] as const)
      expect(
        plainText(trueFalseItem('zakat', lang, createRng(3), bank).question).length,
      ).toBeGreaterThan(0);
  });
});

describe('the 60-second round', () => {
  const t0 = 1_000_000;

  test('a right answer: score and streak up; the best streak is kept', () => {
    let round = startRound(item('a'), t0);
    round = answerRound(round, true, item('b'), t0 + 1000);
    round = answerRound(round, true, item('c', false), t0 + 2000);
    expect(round).toMatchObject({ score: 2, streak: 2, best: 2 });
    round = answerRound(round, true, item('d'), t0 + 3000);
    expect(round).toMatchObject({ score: 2, streak: 0, best: 2 });
    expect(round.current.id).toBe('d');
  });

  test('a wrong answer costs 3 seconds and goes to the missed list', () => {
    let round = startRound(item('a'), t0);
    expect(timeLeft(round, t0)).toBe(ROUND_MS);
    round = answerRound(round, false, item('b'), t0 + 10_000);
    expect(PENALTY_MS).toBe(3000);
    expect(timeLeft(round, t0 + 10_000)).toBe(ROUND_MS - 10_000 - 3000);
    expect(round.missed.map((m) => m.item.id)).toEqual(['a']);
    expect(round.missed[0]!.answer).toBe(false);
  });

  test('at 0 s the round ends and takes no more answers', () => {
    let round = startRound(item('a'), t0);
    expect(tickRound(round, t0 + 59_000).endedAt).toBeNull();
    round = tickRound(round, t0 + 60_000);
    expect(round.endedAt).toBe(t0 + 60_000);
    expect(answerRound(round, true, item('b'), t0 + 60_500)).toBe(round);
  });

  test('a penalty that uses up the time ends the round at once', () => {
    let round = startRound(item('a'), t0);
    round = answerRound(round, false, item('b'), t0 + 58_000);
    expect(round.endedAt).toBe(t0 + 58_000);
    expect(timeLeft(round, t0 + 58_000)).toBe(0);
  });
});
