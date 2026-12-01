import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { normalizeArabic } from '../../../../src/content/text/arabic';
import { buildDb } from '../buildDb';
import { writeFixtureContent } from '../fixture';

function fixture(): string {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-db-')), 'content');
  writeFixtureContent(dir);
  return dir;
}

function query<T>(file: string, sql: string, ...params: (string | number)[]): T[] {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(sql).all(...params) as T[];
  } finally {
    db.close();
  }
}

describe('buildDb', () => {
  const dir = fixture();
  const file = join(dir, 'content.db');
  buildDb(dir, file);

  it('fills every table from the content folder', () => {
    const count = (table: string) =>
      query<{ n: number }>(file, `SELECT count(*) AS n FROM ${table}`)[0]?.n;
    expect({
      books: count('books'),
      chapters: count('chapters'),
      paragraphs: count('paragraphs'),
      topics: count('topics'),
      questions: count('questions'),
      fiqh_items: count('fiqh_items'),
      fiqh_tables: count('fiqh_tables'),
      documents: count('documents'),
      pages: count('pages'),
    }).toEqual({
      books: 3,
      chapters: 3,
      paragraphs: 5,
      topics: 1,
      questions: 1,
      fiqh_items: 6,
      fiqh_tables: 3,
      documents: 2,
      pages: 3,
    });
  });

  it('keeps the books in their fixed order', () => {
    expect(
      query<{ id: string }>(file, 'SELECT id FROM books ORDER BY ord').map((r) => r.id),
    ).toEqual(['quduri', 'jawhara', 'lubab']);
  });

  it('stores every paragraph once, as its own HTML, in chapter order', () => {
    const rows = query<{ html: string }>(
      file,
      "SELECT html FROM paragraphs WHERE chapter_id = 'quduri-k01-1' ORDER BY ord",
    );
    expect(rows.map((r) => r.html.split('>')[0])).toEqual([
      '<h1 id="quduri-k01-p0001"',
      '<h2 id="quduri-k01-p0002"',
      '<p id="quduri-k01-p0003"',
    ]);
    expect(query(file, "SELECT notes_html FROM chapters WHERE id = 'quduri-k01-1'")).toEqual([
      { notes_html: null },
    ]);
  });

  it('finds a book paragraph by a search without harakat', () => {
    const hits = query<{ id: string }>(
      file,
      'SELECT p.id FROM search_paragraphs s JOIN paragraphs p ON p.seq = s.rowid WHERE search_paragraphs MATCH ?',
      normalizeArabic('مَسْحِ'),
    );
    expect(hits).toEqual([{ id: 'quduri-k01-p0003' }]);
  });

  it('finds a question by its words in each language', () => {
    const find = (match: string) =>
      query<{ id: string }>(
        file,
        'SELECT q.id FROM search_questions s JOIN questions q ON q.seq = s.rowid WHERE search_questions MATCH ?',
        match,
      );
    expect(find('uz : barmoq')).toEqual([{ id: 'qd-0001' }]);
    expect(find('tr : parmak')).toEqual([{ id: 'qd-0001' }]);
    expect(find(`ar : ${normalizeArabic('النَّاصِيَةُ')}`)).toEqual([{ id: 'qd-0001' }]);
    expect(find('tr : barmoq')).toEqual([]);
  });

  it('keeps no second copy of the text in the search indexes', () => {
    expect(query(file, "SELECT name FROM sqlite_master WHERE name LIKE 'search%content'")).toEqual(
      [],
    );
  });

  it('records the content version of the manifest', () => {
    expect(
      query<{ key: string; value: string }>(file, 'SELECT key, value FROM meta ORDER BY key'),
    ).toEqual([
      {
        key: 'contentVersion',
        value: (
          JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as { contentVersion: string }
        ).contentVersion,
      },
      { key: 'schemaVersion', value: '1' },
    ]);
  });

  it('renders the About pages, with the Quran font class', () => {
    const [ar] = query<{ html: string }>(file, "SELECT html FROM pages WHERE id = 'about-ar'");
    expect(ar?.html).toContain('<span class="quran">﴿قُوا أَنْفُسَكُمْ﴾</span>');
  });

  // The phone keeps its copy of content.db under this version, so it must change whenever the file does:
  // also when only the layout or the formatting changed and the content itself did not.
  it('writes a version beside the database that is the fingerprint of the file itself', () => {
    const { version } = JSON.parse(readFileSync(`${file}.version.json`, 'utf8')) as {
      version: string;
    };
    expect(version).toBe(createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16));
  });

  it('gives a byte-identical file on a second build', () => {
    const other = join(dir, 'second.db');
    buildDb(dir, other);
    const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
    expect(hash(other)).toBe(hash(file));
  });

  it('stops on a record that breaks its schema, naming the file', () => {
    const broken = fixture();
    const path = join(broken, 'tests/quduri/questions.json');
    const questions = JSON.parse(readFileSync(path, 'utf8')) as { options: { tr: string[] } }[];
    questions[0]?.options.tr.pop();
    writeFileSync(path, JSON.stringify(questions));
    expect(() => buildDb(broken, join(broken, 'content.db'))).toThrow(
      /tests\/quduri\/questions\.json/,
    );
  });
});
