import { Directory, File, Paths } from 'expo-file-system';

/**
 * Where the app keeps its copy of content.db. expo-sqlite copies the bundled file into this folder on
 * first launch; the folder is in the cache, which phones never back up (the file is too big for Android
 * Auto Backup, docs/PLAN.md §6) and may empty when storage runs low; the app then simply copies it again.
 */

/** The file name carries the content version, so an app or content update never opens an old copy. */
export function contentDbFileName(contentVersion: string): string {
  return `content-${contentVersion}.db`;
}

export function contentDbDirectory(): Directory {
  return new Directory(Paths.cache, 'content');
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
