import {
  assertContentDb,
  type ContentFiles,
  contentDbFileName,
  isBundledAssetCopy,
  prepareContentDb,
  removeContentDb,
  staleContentFiles,
} from '../contentDb';

/** The content folder of a phone, in memory. `failCopy` stops the copy halfway, leaving what it wrote. */
function phone(initial: string[] = [], options: { failCopy?: boolean } = {}) {
  const names = new Set(initial);
  const copies: string[] = [];
  const files: ContentFiles = {
    exists: (name) => names.has(name),
    remove: (name) => {
      names.delete(name);
    },
    rename: (from, to) => {
      if (!names.delete(from)) throw new Error(`no file ${from}`);
      names.add(to);
    },
    importBundled: async (name) => {
      copies.push(name);
      names.add(name);
      if (options.failCopy) throw new Error('No space left on device');
    },
  };
  return { files, names, copies };
}

describe('prepareContentDb', () => {
  it('copies under a temporary name and renames only when the copy is complete', async () => {
    const { files, names, copies } = phone();
    await prepareContentDb('content-a.db', files);
    expect(copies).toEqual(['content-a.db.tmp']);
    expect([...names]).toEqual(['content-a.db']);
  });

  it('copies nothing when the database is already there (every start after the first)', async () => {
    const { files, copies } = phone(['content-a.db']);
    await prepareContentDb('content-a.db', files);
    expect(copies).toEqual([]);
  });

  it('a copy that fails halfway never looks like a finished database, and is made again next time', async () => {
    const full = phone([], { failCopy: true });
    await expect(prepareContentDb('content-a.db', full.files)).rejects.toThrow('No space left');
    expect(full.names.has('content-a.db')).toBe(false);

    const later = phone([...full.names]);
    await prepareContentDb('content-a.db', later.files);
    expect(later.names.has('content-a.db')).toBe(true);
    expect(later.copies).toEqual(['content-a.db.tmp']);
  });

  it('after a broken database is removed (Try again), a fresh copy is made', async () => {
    const { files, copies } = phone(['content-a.db']);
    removeContentDb('content-a.db', files);
    removeContentDb('content-a.db', files); // nothing left: no error
    await prepareContentDb('content-a.db', files);
    expect(copies).toEqual(['content-a.db.tmp']);
  });
});

describe('assertContentDb', () => {
  const database = (getFirstAsync: () => Promise<unknown>) => ({
    getFirstAsync: getFirstAsync as <T>(source: string) => Promise<T | null>,
    closeAsync: jest.fn(async () => {}),
  });

  it('accepts a content database and leaves it open', async () => {
    const db = database(async () => ({ value: '3a57d83e4dfe9155' }));
    await expect(assertContentDb(db)).resolves.toBeUndefined();
    expect(db.closeAsync).not.toHaveBeenCalled();
  });

  // expo-sqlite keeps open connections by path: an open broken database would be handed out again.
  it('closes a file that is not a content database before failing', async () => {
    const broken = database(async () => {
      throw new Error('file is not a database');
    });
    await expect(assertContentDb(broken)).rejects.toThrow('file is not a database');
    expect(broken.closeAsync).toHaveBeenCalledTimes(1);

    const empty = database(async () => null);
    await expect(assertContentDb(empty)).rejects.toThrow('no content version');
    expect(empty.closeAsync).toHaveBeenCalledTimes(1);
  });
});

describe('contentDbFileName', () => {
  it('file name changes with the database version, so an update never opens an old copy', () => {
    expect(contentDbFileName('3a57d83e4dfe9155')).toBe('content-3a57d83e4dfe9155.db');
    expect(contentDbFileName('b9fb31c451892a2e')).not.toBe(contentDbFileName('3a57d83e4dfe9155'));
  });
});

describe('staleContentFiles', () => {
  it("lists older versions' copies and their SQLite side files, never the current one", () => {
    const current = 'content-new.db';
    expect(
      staleContentFiles(['content-old.db', 'content-old.db-journal', 'content-new.db', 'content-new.db-wal', 'content-new.db.building'], current),
    ).toEqual(['content-old.db', 'content-old.db-journal', 'content-new.db.building']);
  });
});

describe('isBundledAssetCopy', () => {
  it("recognises Android's temporary copy of a bundled database", () => {
    expect(isBundledAssetCopy('ExponentAsset-0f3c9a.db')).toBe(true);
    expect(isBundledAssetCopy('ExponentAsset-0f3c9a.ttf')).toBe(false);
    expect(isBundledAssetCopy('content-new.db')).toBe(false);
  });
});
