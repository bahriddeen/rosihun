import { fireEvent, screen } from '@testing-library/react-native';

import { exportBackup } from '@/db/backup';
import { notifyUserDataChanged } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { BackupSheet } from '../BackupSheet';
import { pickBackup, shareBackup } from '../backupFile';
import * as analytics from '@/lib/analytics/analytics';
import * as backupDb from '@/db/backup';

jest.mock('../backupFile', () => ({ pickBackup: jest.fn(), shareBackup: jest.fn() }));
jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));
jest.mock('@/db/userQuery', () => ({
  ...jest.requireActual<object>('@/db/userQuery'),
  notifyUserDataChanged: jest.fn(),
}));

/** A backup file's text from another phone: one note, one highlight, one bookmark, one test. */
async function otherPhoneFile(): Promise<string> {
  const other = await memoryUserDb();
  await other.exec(`
    INSERT INTO bookmarks VALUES ('b1', 'quduri', 'c1', 'p1', 'Kitob at-tahorat', 100);
    INSERT INTO highlights VALUES ('h1', 'quduri', 'c1', 'p1', 0, 'p1', 9, 'qol', 'a', 'b', 1, NULL, 0, 100, 100);
    INSERT INTO highlights VALUES ('h2', 'quduri', 'c1', 'p2', 2, 'p2', 7, 'yuz', 'c', 'd', 2, 'izoh', 0, 100, 100);
    INSERT INTO attempts VALUES ('a1', 'quduri', NULL, 'practice', '["t1"]', 10, 7, 2, 1, 70, NULL, 0, 90, 100, 0);
  `);
  const text = JSON.stringify(await exportBackup(other, 1));
  other.close();
  return text;
}

const fileFromOtherPhone = async () => ({ kind: 'file' as const, text: await otherPhoneFile() });

const bookmarkIds = (db: TestUserDb) =>
  db.all<{ id: string }>('SELECT id FROM bookmarks ORDER BY id', []);

let db: TestUserDb;
const onClose = jest.fn();
const open = () => renderWithProviders(<BackupSheet visible onClose={onClose} />, { userDb: db });

beforeEach(async () => {
  db = await memoryUserDb();
  await db.exec(`INSERT INTO bookmarks VALUES ('b9', 'quduri', 'c2', 'p9', 'x', 50)`);
  jest.mocked(shareBackup).mockReset().mockResolvedValue();
  jest.mocked(pickBackup).mockReset();
  jest.mocked(notifyUserDataChanged).mockClear();
  jest.mocked(reportError).mockClear();
  onClose.mockClear();
});
afterEach(() => db.close());

describe('BackupSheet', () => {
  test('offers saving a backup and restoring one; everything labelled', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'Zaxira nusxa oliş' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' })).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Save hands the file to the share sheet', async () => {
    await open();
    const track = jest.spyOn(analytics, 'track');
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxa oliş' }));
    expect(shareBackup).toHaveBeenCalledWith(db, 'Zaxira nusxani saqlaş');
    expect(track.mock.calls).toEqual([['backup_shared', {}]]);
  });

  test('a failed save says so and is reported', async () => {
    jest.mocked(shareBackup).mockRejectedValue(new Error('no space'));
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxa oliş' }));
    expect(await screen.findByText('Nimadir xato ketdi')).toBeTruthy();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'backup.save');
  });

  test('cancelling the file picker changes nothing', async () => {
    jest.mocked(pickBackup).mockResolvedValue({ kind: 'cancelled' });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    expect(screen.getByRole('button', { name: 'Zaxira nusxa oliş' })).toBeTruthy();
    expect(notifyUserDataChanged).not.toHaveBeenCalled();
  });

  test('a backup file: what it holds, then Merge keeps both', async () => {
    jest.mocked(pickBackup).mockResolvedValue(await fileFromOtherPhone());
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    expect(await screen.findByText('Izohlar · 1')).toBeTruthy();
    expect(screen.getByText('Belgilar · 1')).toBeTruthy();
    expect(screen.getByText('Xatçöplar · 1')).toBeTruthy();
    expect(screen.getByText('Testlar · 1')).toBeTruthy();
    expect(screen.getByText('Kartoçkalar · 0')).toBeTruthy();
    expectEveryPressableLabelled(screen);
    const track = jest.spyOn(analytics, 'track');
    await fireEvent.press(screen.getByRole('button', { name: /^Birlaştiriş/ }));
    expect(await screen.findByText('Ma’lumotlar tiklandi')).toBeTruthy();
    expect(await bookmarkIds(db)).toEqual([{ id: 'b1' }, { id: 'b9' }]);
    expect(notifyUserDataChanged).toHaveBeenCalledTimes(1);
    expect(track.mock.calls).toEqual([['backup_restored', { mode: 'merge' }]]);
  });

  test('Replace asks again, then the phone holds only the file’s data', async () => {
    jest.mocked(pickBackup).mockResolvedValue(await fileFromOtherPhone());
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Almaştiriş/ }));
    expect(screen.getByText('Hozirgi ma’lumotlar öçirilsinmi?')).toBeTruthy();
    expect(await bookmarkIds(db)).toEqual([{ id: 'b9' }]);
    await fireEvent.press(screen.getByRole('button', { name: 'Öçirib, almaştiriş' }));
    expect(await screen.findByText('Ma’lumotlar tiklandi')).toBeTruthy();
    expect(await bookmarkIds(db)).toEqual([{ id: 'b1' }]);
    expect(notifyUserDataChanged).toHaveBeenCalledTimes(1);
  });

  test('a restore in progress shows that it runs, offers no buttons and keeps the sheet open', async () => {
    jest.mocked(pickBackup).mockResolvedValue(await fileFromOtherPhone());
    let release = () => {};
    const real = jest.requireActual<typeof backupDb>('@/db/backup').importBackup;
    const held = jest.spyOn(backupDb, 'importBackup').mockImplementation(async (...args) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return real(...args);
    });
    try {
      await open();
      await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
      await fireEvent.press(await screen.findByRole('button', { name: /^Birlaştiriş/ }));
      expect(screen.getByLabelText('Zaxira nusxa tiklanmoqda…')).toBeTruthy();
      expect(screen.queryByRole('button', { name: /^Birlaştiriş/ })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Bekor qiliş' })).toBeNull();
      // The dimmed area and the close button.
      for (const close of screen.getAllByRole('button', { name: 'Yopiş' })) {
        await fireEvent.press(close);
      }
      expect(onClose).not.toHaveBeenCalled();
      release();
      expect(await screen.findByText('Ma’lumotlar tiklandi')).toBeTruthy();
      expect(await bookmarkIds(db)).toEqual([{ id: 'b1' }, { id: 'b9' }]);
    } finally {
      held.mockRestore();
    }
  });

  test('a restore that worked says so even if the announcement after it fails', async () => {
    jest.mocked(pickBackup).mockResolvedValue(await fileFromOtherPhone());
    jest.mocked(notifyUserDataChanged).mockImplementationOnce(() => {
      throw new Error('listener broke');
    });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Birlaştiriş/ }));
    expect(await screen.findByText('Ma’lumotlar tiklandi')).toBeTruthy();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'backup.announce');
    expect(reportError).not.toHaveBeenCalledWith(expect.anything(), 'backup.restore');
  });

  test('a photo or a huge file is "not a backup", without an error report', async () => {
    jest.mocked(pickBackup).mockResolvedValue({ kind: 'notBackup' });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    expect(await screen.findByText('Bu fayl Rosihun zaxira nusxasi emas')).toBeTruthy();
    expect(reportError).not.toHaveBeenCalled();
  });

  test.each([
    ['{"a":1}', 'Bu fayl Rosihun zaxira nusxasi emas'],
    ['{"app":"rosihun","format":2}', 'Ilovani yangilang'],
    ['{"app":"rosihun"', 'Fayl buzilgan'],
  ])('a wrong file (%s) is refused: %s', async (text, message) => {
    jest.mocked(pickBackup).mockResolvedValue({ kind: 'file', text });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaxira nusxadan tiklaş' }));
    expect(await screen.findByText(message)).toBeTruthy();
    expect(await bookmarkIds(db)).toEqual([{ id: 'b9' }]);
    expect(notifyUserDataChanged).not.toHaveBeenCalled();
    expectEveryPressableLabelled(screen);
  });
});
