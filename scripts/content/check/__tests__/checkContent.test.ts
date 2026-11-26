import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { writeFixtureContent } from '../../db/fixture';
import { checkContent } from '../checkContent';

jest.setTimeout(60_000);

function fixture(): string {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-check-')), 'content');
  writeFixtureContent(dir);
  return dir;
}

function editJson<T>(dir: string, path: string, edit: (value: T) => void): void {
  const value = JSON.parse(readFileSync(join(dir, path), 'utf8')) as T;
  edit(value);
  writeFileSync(join(dir, path), JSON.stringify(value, null, 2));
}

function editText(dir: string, path: string, edit: (text: string) => string): void {
  writeFileSync(join(dir, path), edit(readFileSync(join(dir, path), 'utf8')));
}

type Q = {
  id: string;
  text: { uz: string };
  options: { tr: string[] };
  passage: { link: { paragraphIds: string[] } | null };
};
type Lock = { scopes: Record<string, { entries: Record<string, unknown> }> };

const issue = (file: string, message: RegExp) =>
  expect.objectContaining({ file, message: expect.stringMatching(message) });

describe('checkContent', () => {
  it('passes complete, consistent content', () => {
    expect(checkContent(fixture())).toEqual({ issues: [], emoji: [] });
  });

  it('reports a question with a missing Turkish option', () => {
    const dir = fixture();
    editJson<Q[]>(dir, 'tests/quduri/questions.json', (qs) => qs[0]?.options.tr.pop());
    expect(checkContent(dir).issues).toContainEqual(
      issue('tests/quduri/questions.json', /options/),
    );
  });

  it('reports a broken item by its ID, without a cascade of follow-up problems', () => {
    const dir = fixture();
    editJson<Q[]>(dir, 'tests/quduri/questions.json', (qs) => qs[0]?.options.tr.pop());
    const { issues } = checkContent(dir);
    expect(issues.filter((i) => i.file !== 'manifest.json')).toEqual([
      issue('tests/quduri/questions.json', /qd-0001.*options/),
    ]);
  });

  it('reports an ID used twice', () => {
    const dir = fixture();
    editJson<{ id: string }[]>(dir, 'fiqh/najasat/questions.json', (items) => {
      if (items[0]) items[0].id = 'zakat-question-001';
    });
    expect(checkContent(dir).issues).toContainEqual(
      issue('fiqh/najasat/questions.json', /zakat-question-001.*twice/),
    );
  });

  it('reports a link to a paragraph that does not exist', () => {
    const dir = fixture();
    editJson<Q[]>(dir, 'tests/quduri/questions.json', (qs) => {
      if (qs[0]?.passage.link) qs[0].passage.link.paragraphIds = ['quduri-k01-p9999'];
    });
    expect(checkContent(dir).issues).toContainEqual(
      issue('tests/quduri/questions.json', /quduri-k01-p9999/),
    );
  });

  it('reports an ID deleted from the lock file', () => {
    const dir = fixture();
    editJson<Lock>(dir, 'ids.lock.json', (lock) => {
      delete lock.scopes['quduri:questions']?.entries['qd-0001'];
    });
    expect(checkContent(dir).issues).toContainEqual(issue('ids.lock.json', /qd-0001/));
  });

  it('reports old Uzbek spelling in an Uzbek field', () => {
    const dir = fixture();
    editJson<Q[]>(dir, 'tests/quduri/questions.json', (qs) => {
      if (qs[0]) qs[0].text.uz = 'Bu boʻlgan savol';
    });
    expect(checkContent(dir).issues).toContainEqual(
      issue('tests/quduri/questions.json', /boʻlgan/),
    );
  });

  it('reports a topic whose question count is wrong', () => {
    const dir = fixture();
    editJson<{ questionCount: number }[]>(dir, 'tests/quduri/topics.json', (topics) => {
      if (topics[0]) topics[0].questionCount = 2;
    });
    expect(checkContent(dir).issues).toContainEqual(
      issue('tests/quduri/topics.json', /quduri-k01.*2.*1/),
    );
  });

  it('reports a Resources tab entry for a table that does not exist', () => {
    const dir = fixture();
    editJson<{ tables: { tableId: string }[] }>(dir, 'resources-tab.json', (tab) => {
      if (tab.tables[0]) tab.tables[0].tableId = 'zakat-table-99';
    });
    expect(checkContent(dir).issues).toContainEqual(issue('resources-tab.json', /zakat-table-99/));
  });

  it('reports content edited after the last build', () => {
    const dir = fixture();
    editText(dir, 'pages/about.tr.md', (t) => `${t}\nEk.`);
    expect(checkContent(dir).issues).toContainEqual(issue('manifest.json', /content:build/));
  });

  it('reports a character that no bundled font has', () => {
    const dir = fixture();
    editText(dir, 'pages/about.tr.md', (t) => `${t} 𓀀`);
    expect(checkContent(dir).issues).toContainEqual(issue('pages/about.tr.md', /U\+13000/));
  });

  it('lists the emoji in use, which the phone draws with its own font', () => {
    const dir = fixture();
    editText(dir, 'pages/about.tr.md', (t) => `${t} 🐪`);
    expect(checkContent(dir).emoji).toEqual(['🐪']);
  });

  it('reports a source file that changed since the last build, when the sources are present', () => {
    const dir = fixture();
    const root = mkdtempSync(join(tmpdir(), 'rosihun-root-'));
    mkdirSync(join(root, 'resources'));
    writeFileSync(join(root, 'resources', 'book.docx'), 'new text');
    editJson<{ sources: Record<string, string> }>(dir, 'manifest.json', (m) => {
      m.sources = { 'resources/book.docx': createHash('sha256').update('old text').digest('hex') };
    });
    expect(checkContent(dir, { root }).issues).toContainEqual(
      issue('manifest.json', /resources\/book\.docx.*changed/),
    );
  });
});
