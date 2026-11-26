import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { ManifestSchema } from '../../../../src/content/schema/manifest';
import { normalizeArabic } from '../../../../src/content/text/arabic';
import { CONTENT_DIR } from '../../paths';
import { buildDb } from '../buildDb';

jest.setTimeout(120_000);

describe('content.db from the real content/ folder', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'rosihun-realdb-')), 'content.db');
  const result = buildDb(CONTENT_DIR, file);
  const manifest = ManifestSchema.parse(
    JSON.parse(readFileSync(join(CONTENT_DIR, 'manifest.json'), 'utf8')),
  );
  const db = new DatabaseSync(file, { readOnly: true });
  afterAll(() => db.close());
  const one = (sql: string, ...params: string[]) =>
    db.prepare(sql).get(...params) as Record<string, number | string>;

  it('holds exactly what the manifest counts', () => {
    const c = manifest.counts;
    const paragraphs =
      (c['books.quduri.paragraphs'] ?? 0) +
      (c['books.jawhara.paragraphs'] ?? 0) +
      (c['books.lubab.paragraphs'] ?? 0);
    expect(result.counts.paragraphs).toBe(paragraphs);
    expect(result.counts.questions).toBe(c['tests.quduri.questions']);
    expect(result.counts.topics).toBe(c['tests.quduri.topics']);
    expect(one('SELECT value FROM meta WHERE key = ?', 'contentVersion').value).toBe(
      manifest.contentVersion,
    );
  });

  it('stays a reasonable size for a phone', () => {
    expect(result.bytes).toBeLessThan(30 * 1024 * 1024);
  });

  it('finds the opening ruling of the Quduri by a search without harakat', () => {
    const hit = one(
      "SELECT p.id FROM search_paragraphs s JOIN paragraphs p ON p.seq = s.rowid WHERE search_paragraphs MATCH ? AND p.book_id = 'quduri' ORDER BY s.rank LIMIT 1",
      `"${normalizeArabic('فَفَرْضُ الطَّهَارَةِ')}"`,
    );
    expect(hit.id).toBe('quduri-k01-p0003');
  });
});
