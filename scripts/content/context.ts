import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type IdsLock, IdsLockSchema } from '../../src/content/schema/idsLock';
import { emptyLock, type IdReport } from './lib/ids';
import { findUzbekDoubts, toNewUzbek } from '../../src/content/text/uzbek';
import { type ContentWriter, createWriter } from './lib/writeOutput';

/** What every build step gets: where to write, the ID lock, and where to record totals and reports. */
export type BuildContext = {
  writer: ContentWriter;
  lock: IdsLock;
  /** Totals that end up in manifest.json, e.g. `questions` → 1171. */
  counts: Record<string, number>;
  /** Things a person should look at; written to `content/_review/reports.json`. */
  reports: BuildReports;
  /** Marks an input file as used, so manifest.json records its hash. Returns the path. */
  useSource(path: string): string;
  /** Converts Uzbek text to the new letters and records every changed word for proofreading. */
  uzbek(text: string, where: string): string;
};

export type BuildReports = {
  ids: IdReport[];
  uzbekChanges: { where: string; from: string; to: string }[];
  uzbekDoubts: { where: string; word: string }[];
  /** Test passages that could not be linked to the book (wording differs from the book file). */
  links: { questionId: string; kind: 'passage' | 'commentary'; text: string }[];
  /** Other findings that do not stop the build but a person should check. */
  notes: string[];
};

export const LOCK_FILE = 'ids.lock.json';

export function readLock(contentDir: string): IdsLock {
  const path = join(contentDir, LOCK_FILE);
  return existsSync(path)
    ? IdsLockSchema.parse(JSON.parse(readFileSync(path, 'utf8')))
    : emptyLock();
}

export function createContext(contentDir: string): BuildContext & { sources: ReadonlySet<string> } {
  const sources = new Set<string>();
  const reports: BuildReports = {
    ids: [],
    uzbekChanges: [],
    uzbekDoubts: [],
    links: [],
    notes: [],
  };
  return {
    writer: createWriter(contentDir),
    lock: readLock(contentDir),
    counts: {},
    reports,
    sources,
    useSource(path) {
      sources.add(path);
      return path;
    },
    uzbek(text, where) {
      const { text: converted, changes } = toNewUzbek(text);
      for (const change of changes) reports.uzbekChanges.push({ where, ...change });
      for (const word of findUzbekDoubts(converted)) reports.uzbekDoubts.push({ where, word });
      return converted;
    },
  };
}
