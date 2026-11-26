/**
 * `npm run content:build` — turns the client's files in resources/ into content/.
 * Safe to re-run: it only reads resources/ and scripts/content/config/, only writes content/,
 * and gives byte-identical output for the same input. See docs/PLAN.md §5.
 */
import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';

import { AccessSchema } from '../../src/content/schema/access';
import { findStaleFiles, sha256File, writeManifest } from './lib/manifest';
import { type ContentWriter, createWriter } from './lib/writeOutput';
import { CONTENT_DIR, ROOT, SOURCES } from './paths';

export type BuildContext = {
  writer: ContentWriter;
  /** Totals that end up in manifest.json, e.g. `questions` → 1171. */
  counts: Record<string, number>;
  /** Marks an input file as used, so manifest.json records its hash. */
  useSource(path: string): string;
};

export type BuildStep = { name: string; run(ctx: BuildContext): Promise<void> | void };

const accessStep: BuildStep = {
  name: 'access',
  run(ctx) {
    const access = AccessSchema.parse(
      JSON.parse(readFileSync(ctx.useSource(SOURCES.access), 'utf8')),
    );
    ctx.writer.writeJson('access.json', access);
  },
};

/** Stage 1, in order. Later tasks add their steps here. */
const STEPS: BuildStep[] = [accessStep];

export async function build(contentDir: string = CONTENT_DIR): Promise<void> {
  const writer = createWriter(contentDir);
  const counts: Record<string, number> = {};
  const sources = new Set<string>();
  const ctx: BuildContext = {
    writer,
    counts,
    useSource(path) {
      sources.add(path);
      return path;
    },
  };

  for (const step of STEPS) {
    console.log(`content:build — ${step.name}`);
    await step.run(ctx);
  }

  const stale = findStaleFiles(writer.dir, writer.written);
  if (stale.length > 0) {
    throw new Error(
      `content/ has files this build did not write (left over from an earlier build?):\n  ${stale.join('\n  ')}\n` +
        'Move them to _unused/ if they are no longer needed, then re-run.',
    );
  }

  const sourceHashes = Object.fromEntries(
    [...sources]
      .map((path) => [relative(ROOT, path).split(sep).join('/'), sha256File(path)] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  const manifest = writeManifest(writer, sourceHashes, counts);
  console.log(`content:build — done, contentVersion ${manifest.contentVersion}`);
}

if (require.main === module) {
  build().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
