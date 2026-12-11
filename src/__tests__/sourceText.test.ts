import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(__dirname, '..', '..');
// Direction marks, invisible spaces and soft hyphens: unseen in an editor, so written as \u escapes.
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF\u00AD]/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.(ts|tsx|js)$/.test(entry.name) ? [path] : [];
  });
}

test('no source file holds a raw invisible direction mark or space', () => {
  const files = ['src', 'scripts', 'eslint', 'reader-web'].flatMap((dir) =>
    sourceFiles(join(root, dir)),
  );
  expect(files.length).toBeGreaterThan(100);
  const withRaw = files
    .filter((file) => INVISIBLE.test(readFileSync(file, 'utf8')))
    .map((file) => relative(root, file));
  expect(withRaw).toEqual([]);
});
