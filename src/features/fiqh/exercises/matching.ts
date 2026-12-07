import type { Lang } from '@/content/schema/common';
import type { FiqhMatchingPair } from '@/content/schema/fiqh';
import { shuffled } from '@/features/practice/practice';

/** One matching exercise: pairs to join, e.g. a term and its meaning (Q-Moslash.dc.html). */
export type MatchingSet = { name: string; pairs: { id: string; left: string; right: string }[] };

/** The content's pairs grouped by their `set`, in the content's order. */
export function matchingSets(pairs: readonly FiqhMatchingPair[], lang: Lang): MatchingSet[] {
  const sets = new Map<string, MatchingSet>();
  for (const pair of pairs) {
    // Grouped by the Uzbek name, so every language gets the same sets in the same order.
    const key = pair.set.uz;
    const set = sets.get(key) ?? { name: pair.set[lang], pairs: [] };
    set.pairs.push({ id: pair.id, left: pair.left[lang], right: pair.right[lang] });
    sets.set(key, set);
  }
  return [...sets.values()];
}

/**
 * A matching round: both columns shuffled; a left card is chosen, then its partner on the right.
 * A wrong partner counts a mistake and flashes; the left choice stays, as in the design.
 */
export type MatchingState = {
  left: string[];
  right: string[];
  selected: string | null;
  done: string[];
  mistakes: number;
  /** The right card just tapped wrongly (shown red until the next tap). */
  flash: string | null;
};

export function startMatching(set: MatchingSet, rng: () => number): MatchingState {
  const ids = set.pairs.map((pair) => pair.id);
  return {
    left: shuffled(ids, rng),
    right: shuffled(ids, rng),
    selected: null,
    done: [],
    mistakes: 0,
    flash: null,
  };
}

export function pickLeft(state: MatchingState, id: string): MatchingState {
  if (state.done.includes(id)) return state;
  return { ...state, selected: id, flash: null };
}

export function pickRight(state: MatchingState, id: string): MatchingState {
  if (state.selected === null || state.done.includes(id)) return state;
  if (id === state.selected)
    return { ...state, done: [...state.done, id], selected: null, flash: null };
  return { ...state, mistakes: state.mistakes + 1, flash: id };
}

export function isFinished(state: MatchingState): boolean {
  return state.done.length === state.left.length;
}

/** "Reshuffle and again" (the client's button): the set starts over in a new order. */
export function reshuffle(state: MatchingState, rng: () => number): MatchingState {
  return {
    left: shuffled(state.left, rng),
    right: shuffled(state.right, rng),
    selected: null,
    done: [],
    mistakes: 0,
    flash: null,
  };
}
