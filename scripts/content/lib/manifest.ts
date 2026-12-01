import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { type Manifest, ManifestSchema } from '../../../src/content/schema/manifest';
import type { ContentWriter } from './writeOutput';

/** Files in `content/` that are not content: the manifest, the database (and its version) and the review pages. */
function isContentFile(path: string): boolean {
  return (
    path !== 'manifest.json' &&
    path !== 'content.db' &&
    path !== 'content.db.version.json' &&
    !path.startsWith('_review/')
  );
}

/** Every content file, relative to `contentDir` with `/`, sorted. */
export function listContentFiles(contentDir: string): string[] {
  const files = readdirSync(contentDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => relative(contentDir, join(entry.parentPath, entry.name)).split(sep).join('/'));
  return files.filter(isContentFile).sort();
}

export function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function computeContentVersion(contentDir: string): string {
  const hash = createHash('sha256');
  for (const file of listContentFiles(contentDir)) {
    hash.update(`${file}\0`);
    hash.update(readFileSync(join(contentDir, file)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

/** Content files left over from an earlier build (for example after an output file was renamed). */
export function findStaleFiles(contentDir: string, written: ReadonlySet<string>): string[] {
  return listContentFiles(contentDir).filter((file) => !written.has(file));
}

export function writeManifest(
  writer: ContentWriter,
  sources: Record<string, string>,
  counts: Record<string, number>,
): Manifest {
  const manifest = ManifestSchema.parse({
    schemaVersion: 1,
    contentVersion: computeContentVersion(writer.dir),
    sources,
    counts,
  });
  writer.writeJson('manifest.json', manifest);
  return manifest;
}
