import { getDocumentAsync } from 'expo-document-picker';
import { shareAsync } from 'expo-sharing';

import { memoryUserDb } from '@/test-utils/userDb';

import { pickBackup, shareBackup } from '../backupFile';

const mockWritten = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    writeSync(content: string) {
      mockWritten.set(this.uri, content);
    }
    async text() {
      return mockWritten.get(this.uri) ?? '';
    }
  },
}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

test('the backup is mockWritten as rosihun-backup-<day>.json and shared as JSON', async () => {
  const db = await memoryUserDb();
  const now = new Date(2026, 11, 10, 9, 30).getTime();
  await shareBackup(db, 'Zaxira nusxani saqlaş', now);
  const uri = 'file:///cache/rosihun-backup-2026-12-10.json';
  expect(JSON.parse(mockWritten.get(uri) ?? '')).toMatchObject({ app: 'rosihun', exportedAt: now });
  expect(shareAsync).toHaveBeenCalledWith(uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Zaxira nusxani saqlaş',
  });
  db.close();
});

test('the picked file’s text, or null when the picker is cancelled', async () => {
  mockWritten.set('file:///picked.json', '{"app":"rosihun"}');
  jest
    .mocked(getDocumentAsync)
    .mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///picked.json', name: 'x', lastModified: 0 }],
    })
    .mockResolvedValueOnce({ canceled: true, assets: null });
  expect(await pickBackup()).toBe('{"app":"rosihun"}');
  expect(await pickBackup()).toBeNull();
});
