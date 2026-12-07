import type { FiqhMatchingPair } from '@/content/schema/fiqh';

import fastingPairs from '../../../../../content/fiqh/fasting/matching.json';
import najasatPairs from '../../../../../content/fiqh/najasat/matching.json';
import zakatPairs from '../../../../../content/fiqh/zakat/matching.json';
import { createRng } from '../../rng';
import {
  isFinished,
  type MatchingSet,
  matchingSets,
  pickLeft,
  pickRight,
  reshuffle,
  startMatching,
} from '../matching';

const LANGS = ['uz', 'tr', 'ar'] as const;
const OLD_UZBEK = /[oOgG][ʻ‘'`]|sh|ch/i;
const CONTENT: Record<string, FiqhMatchingPair[]> = {
  zakat: zakatPairs,
  fasting: fastingPairs,
  najasat: najasatPairs,
};
const set: MatchingSet = {
  name: 'Atamalar',
  pairs: [
    { id: 'p1', left: 'Ğaliza', right: 'Oğir najosat' },
    { id: 'p2', left: 'Xafifa', right: 'Yengil najosat' },
    { id: 'p3', left: 'Dirham', right: 'Afv qilinadigan miqdor' },
  ],
};

describe('matchingSets', () => {
  test.each(Object.keys(CONTENT))(
    '%s: sets in every language, the same pairs and IDs',
    (chapter) => {
      const byLang = LANGS.map((lang) => matchingSets(CONTENT[chapter]!, lang));
      expect(byLang[0]!.length).toBeGreaterThan(0);
      const ids = (sets: MatchingSet[]) => sets.map((s) => s.pairs.map((p) => p.id));
      expect(ids(byLang[1]!)).toEqual(ids(byLang[0]!));
      expect(ids(byLang[2]!)).toEqual(ids(byLang[0]!));
      for (const sets of byLang)
        for (const s of sets) {
          expect(s.name.length).toBeGreaterThan(0);
          expect(s.pairs.length).toBeGreaterThan(1);
        }
      const uzText = byLang[0]!.flatMap((s) => [
        s.name,
        ...s.pairs.flatMap((p) => [p.left, p.right]),
      ]);
      expect(uzText.join(' ')).not.toMatch(OLD_UZBEK);
    },
  );
});

describe('matching state', () => {
  test('both columns hold every pair; nothing is chosen or done at first', () => {
    const state = startMatching(set, createRng(1));
    expect([...state.left].sort()).toEqual(['p1', 'p2', 'p3']);
    expect([...state.right].sort()).toEqual(['p1', 'p2', 'p3']);
    expect(state).toMatchObject({ selected: null, done: [], mistakes: 0, flash: null });
  });

  test('a wrong right card: one mistake, no pair, the left choice stays', () => {
    let state = pickLeft(startMatching(set, createRng(1)), 'p1');
    state = pickRight(state, 'p2');
    expect(state).toMatchObject({ selected: 'p1', done: [], mistakes: 1, flash: 'p2' });
  });

  test('the right card: the pair is done and locked', () => {
    let state = pickLeft(startMatching(set, createRng(1)), 'p1');
    state = pickRight(state, 'p1');
    expect(state).toMatchObject({ selected: null, done: ['p1'], mistakes: 0, flash: null });
    expect(pickLeft(state, 'p1').selected).toBeNull();
    expect(pickRight(pickLeft(state, 'p2'), 'p1')).toMatchObject({ done: ['p1'], mistakes: 0 });
  });

  test('a right card with no left choice does nothing', () => {
    const state = startMatching(set, createRng(1));
    expect(pickRight(state, 'p1')).toEqual(state);
  });

  test('all done → finished', () => {
    let state = startMatching(set, createRng(1));
    for (const id of ['p1', 'p2', 'p3']) state = pickRight(pickLeft(state, id), id);
    expect(isFinished(state)).toBe(true);
  });

  test('"Reshuffle and again" starts the set over in a new order', () => {
    let state = pickRight(pickLeft(startMatching(set, createRng(1)), 'p1'), 'p2');
    state = pickRight(state, 'p1');
    const again = reshuffle(state, createRng(9));
    expect(again).toMatchObject({ selected: null, done: [], mistakes: 0, flash: null });
    expect([...again.left].sort()).toEqual(['p1', 'p2', 'p3']);
  });
});
