import type { Lang } from '@/content/schema/common';
import type { FiqhSortingItem } from '@/content/schema/fiqh';
import { shuffled } from '@/features/practice/practice';

/** One sorting exercise: cards to put into their group, e.g. "heavy or light impurity?" (Q-Saralash). */
export type SortingSet = {
  name: string;
  /** The groups, in the order they first appear in the content. */
  bins: string[];
  items: { id: string; text: string; bin: number }[];
};

/** The content's items grouped by their `set`; each set's groups are its distinct `group` values. */
export function sortingSets(items: readonly FiqhSortingItem[], lang: Lang): SortingSet[] {
  const sets = new Map<string, { set: SortingSet; bins: string[] }>();
  for (const item of items) {
    // Grouped by the Uzbek names, so every language gets the same sets, groups and order.
    const entry = sets.get(item.set.uz) ?? {
      set: { name: item.set[lang], bins: [], items: [] },
      bins: [],
    };
    let bin = entry.bins.indexOf(item.group.uz);
    if (bin < 0) {
      bin = entry.bins.push(item.group.uz) - 1;
      entry.set.bins.push(item.group[lang]);
    }
    entry.set.items.push({ id: item.id, text: item.item[lang], bin });
    sets.set(item.set.uz, entry);
  }
  return [...sets.values()].map((entry) => entry.set);
}

/** A sorting round: the cards in a shuffled queue, and what was chosen for each one so far. */
export type SortingState = {
  queue: string[];
  log: { id: string; chosen: number; right: boolean }[];
};

export function startSorting(set: SortingSet, rng: () => number): SortingState {
  return {
    queue: shuffled(
      set.items.map((item) => item.id),
      rng,
    ),
    log: [],
  };
}

export function currentItem(
  state: SortingState,
  set: SortingSet,
): SortingSet['items'][number] | null {
  const id = state.queue[state.log.length];
  return set.items.find((item) => item.id === id) ?? null;
}

export function itemsLeft(state: SortingState): number {
  return state.queue.length - state.log.length;
}

export function rightCount(state: SortingState): number {
  return state.log.filter((entry) => entry.right).length;
}

/** Puts the current card into `bin`: logged ✓ or ✗ (the right group is the item's own). */
export function choose(state: SortingState, set: SortingSet, bin: number): SortingState {
  const item = currentItem(state, set);
  if (item === null) return state;
  return { ...state, log: [...state.log, { id: item.id, chosen: bin, right: item.bin === bin }] };
}
