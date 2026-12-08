/**
 * A repeatable random function (mulberry32): the same seed always gives the same numbers, so a
 * generated question can be made again exactly (for review screens and for tests).
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh seed for `createRng`. */
export const randomSeed = (): number => Math.floor(Math.random() * 2 ** 32);

/** A fresh random sequence (a new test, a new workshop problem). */
export const randomRng = (): (() => number) => createRng(randomSeed());
