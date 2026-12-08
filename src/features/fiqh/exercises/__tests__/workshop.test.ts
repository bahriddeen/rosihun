import type { Workshop } from '../../questions';
import { checkWorkshop, workshopSolution } from '../workshop';

// 35 camels: one Bint maxoz (BM), as the client's camel table says.
const camels: Workshop = {
  type: 'herd',
  keys: ['CZ', 'HK', 'BL', 'BM', 'SH'],
  solutions: [{ BM: 1 }],
};
// 73 cows: one Tabi' and one Musinna.
const cows: Workshop = { type: 'herd', keys: ['TB', 'MS'], solutions: [{ TB: 1, MS: 1 }] };
// 120 cows: three Musinna or four Tabi' are both right.
const cows120: Workshop = {
  type: 'herd',
  keys: ['TB', 'MS'],
  solutions: [{ MS: 3 }, { TB: 4 }],
};
const sheepNone: Workshop = { type: 'herd', keys: ['SH'], solutions: [{}] };
const crop: Workshop = { type: 'num', value: 12.5, unit: 'kg' };
const none: Workshop = { type: 'num', value: null, unit: 'kun' };

describe('checkWorkshop (the client’s rule)', () => {
  test('35 camels: one Bint maxoz is right, one Bint labun is wrong', () => {
    expect(checkWorkshop(camels, { counts: { BM: 1 } })).toBe(true);
    expect(checkWorkshop(camels, { counts: { BM: 1, SH: 0 } })).toBe(true);
    expect(checkWorkshop(camels, { counts: { BL: 1 } })).toBe(false);
    expect(checkWorkshop(camels, { counts: { BM: 1, SH: 1 } })).toBe(false);
    expect(checkWorkshop(camels, { counts: {} })).toBe(false);
  });

  test('every animal must match; any of several solutions counts', () => {
    expect(checkWorkshop(cows, { counts: { TB: 1, MS: 1 } })).toBe(true);
    expect(checkWorkshop(cows, { counts: { TB: 1 } })).toBe(false);
    expect(checkWorkshop(cows120, { counts: { MS: 3 } })).toBe(true);
    expect(checkWorkshop(cows120, { counts: { TB: 4 } })).toBe(true);
    expect(checkWorkshop(cows120, { counts: { TB: 2, MS: 1 } })).toBe(false);
  });

  test('a herd below the minimum: no animal at all is the answer', () => {
    expect(checkWorkshop(sheepNone, { counts: {} })).toBe(true);
    expect(checkWorkshop(sheepNone, { counts: { SH: 0 } })).toBe(true);
    expect(checkWorkshop(sheepNone, { counts: { SH: 1 } })).toBe(false);
  });

  test('numbers: a comma or a dot, spaces between thousands, within 0.011', () => {
    expect(checkWorkshop(crop, { value: '12,5', none: false })).toBe(true);
    expect(checkWorkshop(crop, { value: '12.5', none: false })).toBe(true);
    expect(checkWorkshop(crop, { value: ' 12.51 ', none: false })).toBe(true);
    expect(checkWorkshop(crop, { value: '12.52', none: false })).toBe(false);
    expect(checkWorkshop(crop, { value: '', none: false })).toBe(false);
    expect(checkWorkshop(crop, { value: 'abc', none: false })).toBe(false);
    expect(
      checkWorkshop({ type: 'num', value: 37500, unit: 'söm' }, { value: '37 500', none: false }),
    ).toBe(true);
  });

  test('"2,375" can be a decimal and "37.500" a thousands group (Uzbek and Turkish writing)', () => {
    const exact = { type: 'num', value: 2.375, unit: 'kg' } as const;
    expect(checkWorkshop(exact, { value: '2,375', none: false })).toBe(true);
    expect(checkWorkshop(exact, { value: '2.375', none: false })).toBe(true);
    const money = { type: 'num', value: 37500, unit: 'söm' } as const;
    expect(checkWorkshop(money, { value: '37.500', none: false })).toBe(true);
    expect(checkWorkshop(money, { value: '37,500', none: false })).toBe(true);
    expect(checkWorkshop(money, { value: '37,5', none: false })).toBe(false);
  });

  test('numbers typed with Arabic digits, the Arabic decimal mark, or commas between thousands', () => {
    const money = { type: 'num', value: 37500, unit: 'söm' } as const;
    expect(checkWorkshop(money, { value: '٣٧٥٠٠', none: false })).toBe(true);
    expect(checkWorkshop(money, { value: '۳۷۵۰۰', none: false })).toBe(true);
    expect(checkWorkshop(money, { value: '37,500', none: false })).toBe(true);
    expect(checkWorkshop(money, { value: '1,234,5', none: false })).toBe(false);
    expect(checkWorkshop(crop, { value: '١٢٫٥', none: false })).toBe(true);
    expect(checkWorkshop(crop, { value: '12,50', none: false })).toBe(true);
  });

  test('"none" is right only when nothing is due, and wrong when something is', () => {
    expect(checkWorkshop(none, { value: '', none: true })).toBe(true);
    expect(checkWorkshop(none, { value: '0', none: false })).toBe(false);
    expect(checkWorkshop(crop, { value: '12,5', none: true })).toBe(false);
  });

  test('an answer of the other kind is wrong', () => {
    expect(checkWorkshop(crop, { counts: { BM: 1 } })).toBe(false);
    expect(checkWorkshop(camels, { value: '1', none: false })).toBe(false);
  });
});

describe('workshopSolution', () => {
  test('the first solution, or the number, or "none"', () => {
    expect(workshopSolution(camels)).toEqual({ type: 'herd', counts: { BM: 1 } });
    expect(workshopSolution(crop)).toEqual({ type: 'num', value: 12.5 });
    expect(workshopSolution(none)).toEqual({ type: 'num', value: null });
  });
});
