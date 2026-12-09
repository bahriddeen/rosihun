import { openDatabaseAsync } from 'expo-sqlite';

import { reportError } from '@/lib/reportError';

import { openUserDb } from '../userDb';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

test('a failed open that also fails to close keeps the real error and reports the closing one', async () => {
  const broken = new Error('disk I/O error');
  const closing = new Error('database is locked');
  jest.mocked(openDatabaseAsync).mockResolvedValue({
    execAsync: jest.fn().mockRejectedValue(broken),
    closeAsync: jest.fn().mockRejectedValue(closing),
  } as unknown as Awaited<ReturnType<typeof openDatabaseAsync>>);
  await expect(openUserDb()).rejects.toBe(broken);
  expect(reportError).toHaveBeenCalledWith(closing, 'userDb.close');
});
