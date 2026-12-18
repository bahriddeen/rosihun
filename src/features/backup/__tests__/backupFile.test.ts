import { getDocumentAsync } from 'expo-document-picker';
import { shareAsync } from 'expo-sharing';

import { memoryUserDb } from '@/test-utils/userDb';

import { MAX_BACKUP_BYTES, pickBackup, removeOldBackups, shareBackup } from '../backupFile';

const mockWritten = new Map<string, string>();
const mockRead: string[] = [];
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    get name() {
      return this.uri.split('/').pop() ?? '';
    }
    writeSync(content: string) {
      mockWritten.set(this.uri, content);
    }
    get exists() {
      return mockWritten.has(this.uri);
    }
    delete() {
      mockWritten.delete(this.uri);
    }
    get size() {
      return mockWritten.get(this.uri)?.length ?? 0;
    }
    async text() {
      mockRead.push(this.uri);
      const text = mockWritten.get(this.uri);
      if (text === undefined) throw new Error('Unable to decode the file as UTF-8');
      return text;
    }
  }
  class Directory {
    path: string;
    constructor(path: string) {
      this.path = path;
    }
    list() {
      return [...mockWritten.keys()]
        .filter((key) => key.startsWith(`${this.path}/`))
        .map((key) => new File(key));
    }
  }
  return { Paths: { cache: 'file:///cache' }, File, Directory };
});
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

test('the backup is mockWritten as rosihun-backup-<day>.json and shared as JSON', async () => {
  const db = await memoryUserDb();
  const now = new Date(2026, 11, 10, 9, 30).getTime();
  let shared = '';
  jest.mocked(shareAsync).mockImplementationOnce(async (url) => {
    shared = mockWritten.get(url) ?? '';
  });
  await shareBackup(db, 'Zaxira nusxani saqlaş', now);
  const uri = 'file:///cache/rosihun-backup-2026-12-10.json';
  expect(JSON.parse(shared)).toMatchObject({ app: 'rosihun', exportedAt: now });
  expect(shareAsync).toHaveBeenCalledWith(uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Zaxira nusxani saqlaş',
  });
  db.close();
});

test('earlier backups (with notes) leave the cache; other cache files stay (R6)', async () => {
  mockWritten.set('file:///cache/rosihun-backup-2026-12-01.json', '{}');
  mockWritten.set('file:///cache/ExponentAsset-1.ttf', 'font');
  removeOldBackups();
  expect(mockWritten.has('file:///cache/rosihun-backup-2026-12-01.json')).toBe(false);
  expect(mockWritten.has('file:///cache/ExponentAsset-1.ttf')).toBe(true);

  const db = await memoryUserDb();
  mockWritten.set('file:///cache/rosihun-backup-2026-12-02.json', '{}');
  await shareBackup(db, 'x', new Date(2026, 11, 11, 9, 30).getTime());
  expect(mockWritten.has('file:///cache/rosihun-backup-2026-12-02.json')).toBe(false);
  // The new one stays: the app it was shared to (Google Drive…) may still be reading it.
  expect(mockWritten.has('file:///cache/rosihun-backup-2026-12-11.json')).toBe(true);
  db.close();
});

const picked = (asset: { uri: string; size?: number; mimeType?: string }) =>
  jest
    .mocked(getDocumentAsync)
    .mockResolvedValueOnce({ canceled: false, assets: [{ name: 'x', lastModified: 0, ...asset }] });

beforeEach(() => {
  mockRead.length = 0;
});

test('the picked file’s text, or cancelled', async () => {
  mockWritten.set('file:///picked.json', '{"app":"rosihun"}');
  picked({ uri: 'file:///picked.json', mimeType: 'application/json' });
  jest.mocked(getDocumentAsync).mockResolvedValueOnce({ canceled: true, assets: null });
  expect(await pickBackup()).toEqual({ kind: 'file', text: '{"app":"rosihun"}' });
  expect(await pickBackup()).toEqual({ kind: 'cancelled' });
  // The picker's copy in the cache is removed once read.
  expect(mockWritten.has('file:///picked.json')).toBe(false);
});

test('a file over 20 MB is not a backup, and is not read', async () => {
  mockWritten.set('file:///huge.json', '{}');
  picked({ uri: 'file:///huge.json', size: MAX_BACKUP_BYTES + 1 });
  expect(await pickBackup()).toEqual({ kind: 'notBackup' });
  expect(mockRead).toEqual([]);
  expect(mockWritten.has('file:///huge.json')).toBe(false);
});

test('a photo, a video or a sound is not a backup, and is not read', async () => {
  for (const mimeType of ['image/jpeg', 'video/mp4', 'audio/mpeg']) {
    mockWritten.set('file:///media', 'x');
    picked({ uri: 'file:///media', size: 1, mimeType });
    expect(await pickBackup()).toEqual({ kind: 'notBackup' });
  }
  expect(mockRead).toEqual([]);
});

test('a file that can’t be read as text is not a backup', async () => {
  picked({ uri: 'file:///binary', size: 10 });
  expect(await pickBackup()).toEqual({ kind: 'notBackup' });
});
