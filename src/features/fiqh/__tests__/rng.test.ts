import { createRng } from '../rng';

describe('createRng', () => {
  it('repeats the same numbers for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('gives numbers from 0 up to (not including) 1', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const n = rng();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it('gives different numbers for different seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });
});
