import { createHash } from 'node:crypto';

import { cleanText } from '../../../src/content/text/clean';
import { normalizeArabic } from '../../../src/content/text/arabic';
import type { IdsLock } from '../../../src/content/schema/idsLock';

/**
 * Permanent IDs (docs/PLAN.md §5 step 6). A re-run keeps every ID, even when the client reorders
 * items, inserts new ones or fixes typos. Items are matched to the lock file by their text:
 *   1. the same normalized text → same ID (identical texts are taken in order, so duplicates keep their order);
 *   2. otherwise a clearly most-similar old text (≥ 80% similar, at least 10 points ahead of the next) → same ID.
 *      The lock keeps only the start and the end of each text, so similarity is the average of both;
 *   3. otherwise a new ID. Old IDs nobody matched are marked `removed`, never deleted or reused.
 * When two old texts fit almost equally well, the match is "unclear": the build stops (finishIds) so a
 * person decides, instead of guessing and attaching a user's notes to the wrong text.
 */

export type { IdsLock };

export type IdReport = {
  scope: string;
  added: string[];
  changed: string[];
  removed: string[];
  unclear: { index: number; sample: string; candidates: string[] }[];
};

const MIN_SIMILARITY = 0.8;
const MIN_LEAD = 0.1;

export function emptyLock(): IdsLock {
  return { version: 1, scopes: {} };
}

function matchText(text: string): string {
  return normalizeArabic(text).toLowerCase();
}

function fingerprint(text: string): string {
  return createHash('sha256').update(matchText(text)).digest('hex').slice(0, 16);
}

function sample(text: string): string {
  return cleanText(text).slice(0, 60);
}

function ending(text: string): string {
  return cleanText(text).slice(-40);
}

/** Similarity of an old text's stored start or end to the same-length part of a new text. */
function partSimilarity(old: string, now: string, fromEnd: boolean): number {
  const a = matchText(old);
  const whole = matchText(now);
  const b = fromEnd ? whole.slice(-Math.max(a.length, 1)) : whole.slice(0, Math.max(a.length, 1));
  return similarity(bigrams(a), bigrams(b));
}

function bigrams(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (let i = 0; i < text.length - 1; i++) {
    const pair = text.slice(i, i + 2);
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }
  return counts;
}

/** Dice coefficient over character pairs: 1 = same text, 0 = nothing in common. */
function similarity(a: Map<string, number>, b: Map<string, number>): number {
  let total = 0;
  let shared = 0;
  for (const n of a.values()) total += n;
  for (const [pair, n] of b) {
    total += n;
    shared += Math.min(n, a.get(pair) ?? 0);
  }
  return total === 0 ? 1 : (2 * shared) / total;
}

/**
 * Gives every item in `items` (in order) its permanent ID within `scope`, updating `lock`.
 * An unclear item gets `''` and is listed in the report; call `finishIds` before writing any output.
 */
export function assignIds(
  lock: IdsLock,
  scope: string,
  makeId: (n: number) => string,
  items: readonly string[],
): { ids: string[]; report: IdReport } {
  const state = (lock.scopes[scope] ??= { next: 1, entries: {} });
  const report: IdReport = { scope, added: [], changed: [], removed: [], unclear: [] };
  const ids: string[] = new Array<string>(items.length).fill('');
  const fps = items.map(fingerprint);

  // Old IDs still available to match, in lock order.
  const unused = new Set(
    Object.entries(state.entries)
      .filter(([, entry]) => !entry.removed)
      .map(([id]) => id),
  );

  // 1. Exact fingerprint.
  const byFp = new Map<string, string[]>();
  for (const id of unused) {
    const fp = state.entries[id]?.fp;
    if (fp !== undefined) byFp.set(fp, [...(byFp.get(fp) ?? []), id]);
  }
  fps.forEach((fp, index) => {
    const id = byFp.get(fp)?.shift();
    if (id !== undefined) {
      ids[index] = id;
      unused.delete(id);
    }
  });

  // 2. Clearly most similar old text, judged by its stored start and end.
  const pending = items.map((_, index) => index).filter((index) => ids[index] === '');
  for (const index of pending) {
    const item = items[index] ?? '';
    const scored = [...unused]
      .map((id) => {
        const entry = state.entries[id];
        const head = partSimilarity(entry?.sample ?? '', item, false);
        const tail = partSimilarity(entry?.end ?? '', item, true);
        return { id, score: (head + tail) / 2 };
      })
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    const second = scored[1];
    if (best === undefined || best.score < MIN_SIMILARITY) continue;
    if (second !== undefined && second.score > best.score - MIN_LEAD) {
      report.unclear.push({
        index,
        sample: sample(item),
        candidates: scored.filter((s) => s.score > best.score - MIN_LEAD).map((s) => s.id),
      });
      continue;
    }
    ids[index] = best.id;
    unused.delete(best.id);
    state.entries[best.id] = { fp: fps[index] ?? '', sample: sample(item), end: ending(item) };
    report.changed.push(best.id);
  }

  // 3. New IDs.
  const unclearIndexes = new Set(report.unclear.map((u) => u.index));
  items.forEach((item, index) => {
    if (ids[index] !== '' || unclearIndexes.has(index)) return;
    const id = makeId(state.next++);
    state.entries[id] = { fp: fps[index] ?? '', sample: sample(item), end: ending(item) };
    ids[index] = id;
    report.added.push(id);
  });

  // Old IDs nobody matched.
  for (const id of unused) {
    const entry = state.entries[id];
    if (entry !== undefined) {
      state.entries[id] = { ...entry, removed: true };
      report.removed.push(id);
    }
  }

  return { ids, report };
}

export class UnclearIdsError extends Error {
  constructor(reports: readonly IdReport[]) {
    const lines = reports.flatMap((r) =>
      r.unclear.map(
        (u) =>
          `  ${r.scope} item ${u.index} "${u.sample}" could be any of: ${u.candidates.join(', ')}`,
      ),
    );
    super(
      `Some items could not be matched to their old IDs with confidence:\n${lines.join('\n')}\n` +
        'Decide which ID each one keeps by editing content/ids.lock.json, then re-run.',
    );
    this.name = 'UnclearIdsError';
  }
}

/** Throws when any report has unclear matches. Call it before writing output that uses the IDs. */
export function finishIds(reports: readonly IdReport[]): void {
  if (reports.some((r) => r.unclear.length > 0)) throw new UnclearIdsError(reports);
}
