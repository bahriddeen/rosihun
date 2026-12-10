import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { exportBackup } from '@/db/backup';
import { localDay } from '@/db/localDay';
import type { UserDb } from '@/db/userDb';

/**
 * Writes the backup to the app's cache and opens the phone's share sheet, where the user saves it
 * (Files, Google Drive, Telegram…). `dialogTitle` is the share sheet's title on Android.
 */
export async function shareBackup(
  db: UserDb,
  dialogTitle: string,
  now = Date.now(),
): Promise<void> {
  const backup = await exportBackup(db, now);
  const file = new File(Paths.cache, `rosihun-backup-${localDay(now)}.json`);
  file.writeSync(JSON.stringify(backup));
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
}

/** The text of a file the user picks, or null if they cancel. Any type: saved copies lose their type. */
export async function pickBackup(): Promise<string | null> {
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? new File(asset.uri).text() : null;
}
