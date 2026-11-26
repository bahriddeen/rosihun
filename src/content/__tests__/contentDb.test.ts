import { contentDbFileName, isBundledAssetCopy, staleContentFiles } from '../contentDb';

describe('contentDbFileName', () => {
  it('file name changes with contentVersion, so an update never opens an old copy', () => {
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
