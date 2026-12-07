import type { FiqhSortingItem } from '@/content/schema/fiqh';

import fastingItems from '../../../../../content/fiqh/fasting/sorting.json';
import najasatItems from '../../../../../content/fiqh/najasat/sorting.json';
import zakatItems from '../../../../../content/fiqh/zakat/sorting.json';
import { createRng } from '../../rng';
import {
  choose,
  currentItem,
  itemsLeft,
  rightCount,
  type SortingSet,
  sortingSets,
  startSorting,
} from '../sorting';

const LANGS = ['uz', 'tr', 'ar'] as const;
const OLD_UZBEK = /[oOgG][ʻ‘'`]|sh|ch/i;
const CONTENT: Record<string, FiqhSortingItem[]> = {
  zakat: zakatItems,
  fasting: fastingItems,
  najasat: najasatItems,
};
const set: SortingSet = {
  name: 'Ğalizami, xafifami?',
  bins: ['Ğaliza', 'Xafifa'],
  items: [
    { id: 's1', text: 'Odam siydigi', bin: 0 },
    { id: 's2', text: 'Qöy siydigi', bin: 1 },
    { id: 's3', text: 'It axlati', bin: 0 },
  ],
};

describe('sortingSets', () => {
  test.each(Object.keys(CONTENT))(
    '%s: sets in every language, the same items and IDs',
    (chapter) => {
      const byLang = LANGS.map((lang) => sortingSets(CONTENT[chapter]!, lang));
      expect(byLang[0]!.length).toBeGreaterThan(0);
      const shape = (sets: SortingSet[]) => sets.map((s) => s.items.map((i) => [i.id, i.bin]));
      expect(shape(byLang[1]!)).toEqual(shape(byLang[0]!));
      expect(shape(byLang[2]!)).toEqual(shape(byLang[0]!));
      for (const sets of byLang)
        for (const s of sets) {
          expect(s.bins.length).toBeGreaterThan(1);
          for (const item of s.items) expect(s.bins[item.bin]).toBeTruthy();
        }
      const uzText = byLang[0]!.flatMap((s) => [s.name, ...s.bins, ...s.items.map((i) => i.text)]);
      expect(uzText.join(' ')).not.toMatch(OLD_UZBEK);
    },
  );

  test('Fasting has a set with three groups', () => {
    expect(sortingSets(fastingItems, 'uz').some((s) => s.bins.length === 3)).toBe(true);
  });
});

describe('sorting state', () => {
  test('one card at a time; a wrong group logs ✗ with the right group; Left counts down', () => {
    let state = startSorting(set, createRng(1));
    expect(itemsLeft(state)).toBe(3);
    const first = currentItem(state, set)!;
    const wrong = first.bin === 0 ? 1 : 0;
    state = choose(state, set, wrong);
    expect(state.log).toEqual([{ id: first.id, chosen: wrong, right: false }]);
    expect(itemsLeft(state)).toBe(2);
    const second = currentItem(state, set)!;
    expect(second.id).not.toBe(first.id);
    state = choose(state, set, second.bin);
    expect(state.log[1]).toEqual({ id: second.id, chosen: second.bin, right: true });
    expect(rightCount(state)).toBe(1);
  });

  test('after the last card there is none, and choosing does nothing', () => {
    let state = startSorting(set, createRng(1));
    for (let i = 0; i < 3; i++) state = choose(state, set, 0);
    expect(currentItem(state, set)).toBeNull();
    expect(itemsLeft(state)).toBe(0);
    expect(choose(state, set, 1)).toBe(state);
  });
});
