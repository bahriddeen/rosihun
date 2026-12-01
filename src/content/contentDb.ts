import { Directory, File, Paths } from 'expo-file-system';

import { reportError } from '@/lib/reportError';

/**
 * Where the app keeps its copy of content.db. expo-sqlite copies the bundled file into this folder on
 * first launch; the folder is in the cache, which phones never back up (the file is too big for Android
 * Auto Backup, docs/PLAN.md §6) and may empty when storage runs low; the app then simply copies it again.
 */

/**
 * The file name carries the database's version (a fingerprint of the file, from `npm run content:db`),
 * so an app or content update never opens an old copy.
 */
export function contentDbFileName(version: string): string {
  return `content-${version}.db`;
}

export function contentDbDirectory(): Directory {
  return new Directory(Paths.cache, 'content');
}

/** The file operations on the content folder; the app's own are in ContentProvider. */
export type ContentFiles = {
  exists(name: string): boolean;
  remove(name: string): void;
  rename(from: string, to: string): void;
  /** Copies the bundled content.db into the content folder under `name`, replacing any such file. */
  importBundled(name: string): Promise<void>;
};

/**
 * Makes sure the database is in the content folder. It is copied under a temporary name and renamed only
 * when complete, so a copy cut short (app closed, storage full) is never mistaken for the database.
 * When the database is already there nothing is copied: on Android a copy means writing 23 MB.
 */
export async function prepareContentDb(name: string, files: ContentFiles): Promise<void> {
  if (files.exists(name)) return;
  const temporary = `${name}.tmp`;
  await files.importBundled(temporary);
  files.rename(temporary, name);
}

/** Before trying again after a failure: a database that would not open is copied afresh. */
export function removeContentDb(name: string, files: ContentFiles): void {
  if (files.exists(name)) files.remove(name);
}

type CheckableDb = {
  getFirstAsync<T>(source: string): Promise<T | null>;
  closeAsync(): Promise<void>;
};

/**
 * Proves the opened file is a content database (SQLite opens damaged and empty files without complaint).
 * If not, it is closed first: expo-sqlite would otherwise hand the same open connection to the next try.
 */
export async function assertContentDb(db: CheckableDb): Promise<void> {
  try {
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM meta WHERE key = 'contentVersion'",
    );
    if (row === null) throw new Error('content.db has no content version');
  } catch (error) {
    await db.closeAsync().catch((closing: unknown) => reportError(closing, 'content.close'));
    throw error;
  }
}

/** Names in the content folder to delete: everything except the current database and its SQLite side files. */
export function staleContentFiles(names: readonly string[], current: string): string[] {
  return names.filter((name) => name !== current && !name.startsWith(`${current}-`));
}

/** On Android, expo-asset first copies a bundled file into the cache as `ExponentAsset-<id>.<ext>`. */
export function isBundledAssetCopy(name: string): boolean {
  return /^ExponentAsset-[^/]*\.db$/.test(name);
}

/**
 * Run after the database opened: deletes the copies of older content versions and Android's temporary
 * copy of the bundled file, so only one 23 MB copy stays on the phone.
 */
export function cleanUpContentCache(current: string): void {
  const directory = contentDbDirectory();
  const files = directory.list().filter((entry): entry is File => entry instanceof File);
  const stale = new Set(staleContentFiles(files.map((file) => file.name), current));
  for (const file of files) if (stale.has(file.name)) file.delete();
  for (const entry of Paths.cache.list()) {
    if (entry instanceof File && isBundledAssetCopy(entry.name)) entry.delete();
  }
}
