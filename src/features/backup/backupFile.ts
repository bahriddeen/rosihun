import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { exportBackup } from '@/db/backup';
import { localDay } from '@/db/localDay';
import type { UserDb } from '@/db/userDb';
import { reportError } from '@/lib/reportError';

/** Removes a copy of the user's data from the cache; a failure is reported, never thrown. */
function removeFromCache(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    reportError(error, 'backup.removeFromCache');
  }
}

const BACKUP_FILE = /^rosihun-backup-.*\.json$/;

/**
 * Removes backups written earlier (they hold the user's notes) from the cache: at app start and before
 * each new one. Not right after sharing: an app such as Google Drive may still be reading the file.
 */
export function removeOldBackups(): void {
  try {
    for (const entry of new Directory(Paths.cache).list()) {
      if (entry instanceof File && BACKUP_FILE.test(entry.name)) removeFromCache(entry);
    }
  } catch (error) {
    reportError(error, 'backup.removeOld');
  }
}

/**
 * Writes the backup to the app's cache and opens the phone's share sheet, where the user saves it
 * (Files, Google Drive, Telegram…). `dialogTitle` is the share sheet's title on Android. The file stays
 * until the next backup or app start (`removeOldBackups`).
 */
export async function shareBackup(
  db: UserDb,
  dialogTitle: string,
  now = Date.now(),
): Promise<void> {
  const backup = await exportBackup(db, now);
  removeOldBackups();
  const file = new File(Paths.cache, `rosihun-backup-${localDay(now)}.json`);
  file.writeSync(JSON.stringify(backup));
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
}

/** A real backup is far smaller (text only); anything bigger is not read into memory. */
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

export type PickedBackup =
  { kind: 'cancelled' } | { kind: 'notBackup' } | { kind: 'file'; text: string };

const MEDIA = /^(image|video|audio)\//;

/**
 * The text of a file the user picks. Any type is offered (saved copies lose their type), but a photo,
 * a video, a sound, a file over 20 MB or one that isn't text is "not a backup", without reading it.
 */
export async function pickBackup(): Promise<PickedBackup> {
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  // The picker's own copy in the cache (copyToCacheDirectory), removed once read.
  const file = new File(asset.uri);
  try {
    if (MEDIA.test(asset.mimeType ?? '') || (asset.size ?? file.size) > MAX_BACKUP_BYTES) {
      return { kind: 'notBackup' };
    }
    // A file that can't be read as text is a binary one whose type didn't give it away.
    const text = await file.text().catch(() => null);
    return text === null ? { kind: 'notBackup' } : { kind: 'file', text };
  } finally {
    removeFromCache(file);
  }
}
