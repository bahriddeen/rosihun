import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createWriter } from '../writeOutput';

function tempContentDir(): string {
  return join(mkdtempSync(join(tmpdir(), 'rosihun-content-')), 'content');
}

describe('createWriter', () => {
  it('writes JSON with sorted keys, 2-space indent and a trailing newline', () => {
    const dir = tempContentDir();
    createWriter(dir).writeJson('a.json', { b: 1, a: { d: 2, c: 3 } });
    expect(readFileSync(join(dir, 'a.json'), 'utf8')).toBe(
      '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}\n',
    );
  });

  it('keeps array order', () => {
    const dir = tempContentDir();
    createWriter(dir).writeJson('a.json', [{ z: 1, y: 2 }, 3]);
    expect(readFileSync(join(dir, 'a.json'), 'utf8')).toBe(
      '[\n  {\n    "y": 2,\n    "z": 1\n  },\n  3\n]\n',
    );
  });

  it('writes text with LF line endings and one trailing newline', () => {
    const dir = tempContentDir();
    createWriter(dir).writeText('books/x/k01.md', 'a\r\nb\n\n');
    expect(readFileSync(join(dir, 'books/x/k01.md'), 'utf8')).toBe('a\nb\n');
  });

  it('creates folders as needed', () => {
    const dir = tempContentDir();
    createWriter(dir).writeJson('fiqh/zakat/questions.json', []);
    expect(existsSync(join(dir, 'fiqh/zakat/questions.json'))).toBe(true);
  });

  it('refuses to write outside the content folder', () => {
    const writer = createWriter(tempContentDir());
    expect(() => writer.writeText('../resources/x.md', 'x')).toThrow(/outside/);
    expect(() => writer.writeJson('/tmp/x.json', {})).toThrow(/outside/);
  });
});
