import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

/**
 * Writes the build's output. Every file goes through here so the output is always byte-identical
 * between runs (sorted JSON keys, LF line endings) and can never land outside `content/`.
 */
export type ContentWriter = {
  /** The absolute path of the content folder. */
  readonly dir: string;
  /** Paths (relative to `dir`, with `/`) written so far, so the build can spot leftover files. */
  readonly written: ReadonlySet<string>;
  writeJson(path: string, value: unknown): void;
  writeText(path: string, text: string): void;
};

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return Object.fromEntries(entries.map(([key, inner]) => [key, sortKeys(inner)]));
  }
  return value;
}

export function createWriter(contentDir: string): ContentWriter {
  const dir = resolve(contentDir);
  const written = new Set<string>();

  function write(path: string, data: string): void {
    const target = resolve(dir, path);
    const rel = relative(dir, target);
    if (isAbsolute(path) || rel.startsWith('..') || rel === '') {
      throw new Error(`Refusing to write ${path}: it is outside the content folder ${dir}`);
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data, 'utf8');
    written.add(rel.split(sep).join('/'));
  }

  return {
    dir,
    written,
    writeJson(path, value) {
      write(path, `${JSON.stringify(sortKeys(value), null, 2)}\n`);
    },
    writeText(path, text) {
      write(path, `${text.replace(/\r\n?/g, '\n').replace(/\n+$/, '')}\n`);
    },
  };
}
