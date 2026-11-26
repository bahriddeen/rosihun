import { answerIndex, toNumber } from '../letters';

describe('answerIndex', () => {
  it.each([
    ['A', 0],
    ['D', 3],
    ['أ', 0],
    ['ب', 1],
    ['ج', 2],
    ['د', 3],
    [' c ', 2],
  ])('%s → %i', (letter, index) => {
    expect(answerIndex(letter)).toBe(index);
  });

  it('gives null for anything else', () => {
    expect(answerIndex('E')).toBeNull();
    expect(answerIndex('')).toBeNull();
  });
});

describe('toNumber', () => {
  it('reads ASCII and Arabic-Indic digits', () => {
    expect(toNumber('12')).toBe(12);
    expect(toNumber('١٢')).toBe(12);
  });

  it('gives NaN for non-numbers', () => {
    expect(toNumber('x')).toBeNaN();
  });
});
