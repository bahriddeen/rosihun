import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { computeContentVersion, findStaleFiles } from '../manifest';
import { createWriter } from '../writeOutput';

function contentWith(files: Record<string, string>): string {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-manifest-')), 'content');
  const writer = createWriter(dir);
  for (const [path, text] of Object.entries(files)) writer.writeText(path, text);
  return dir;
}

describe('computeContentVersion', () => {
  it('is 16 hex characters', () => {
    expect(computeContentVersion(contentWith({ 'a.md': 'x' }))).toMatch(/^[0-9a-f]{16}$/);
  });

  it('does not depend on the order the files were written in', () => {
    const one = contentWith({ 'a.md': 'x', 'b/c.md': 'y' });
    const two = contentWith({ 'b/c.md': 'y', 'a.md': 'x' });
    expect(computeContentVersion(one)).toBe(computeContentVersion(two));
  });

  it('changes when any file changes', () => {
    expect(computeContentVersion(contentWith({ 'a.md': 'x' }))).not.toBe(
      computeContentVersion(contentWith({ 'a.md': 'y' })),
    );
  });

  it('changes when a file is renamed', () => {
    expect(computeContentVersion(contentWith({ 'a.md': 'x' }))).not.toBe(
      computeContentVersion(contentWith({ 'b.md': 'x' })),
    );
  });

  it('ignores the manifest itself, the database and the review pages', () => {
    const plain = contentWith({ 'a.md': 'x' });
    const extra = contentWith({
      'a.md': 'x',
      'manifest.json': '{}',
      'content.db': 'binary',
      '_review/index.html': '<p>',
    });
    expect(computeContentVersion(plain)).toBe(computeContentVersion(extra));
  });
});

describe('findStaleFiles', () => {
  it('lists content files the current build did not write', () => {
    const dir = contentWith({ 'a.md': 'x', 'old/b.md': 'y', 'manifest.json': '{}' });
    expect(findStaleFiles(dir, new Set(['a.md']))).toEqual(['old/b.md']);
  });
});
