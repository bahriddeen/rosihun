/**
 * `npm run content:build` — turns the client's files in resources/ into content/ (Stage 1),
 * then builds content/content.db from content/ (Stage 2, also `npm run content:db`).
 * Safe to re-run: it only reads resources/ and scripts/content/config/, only writes content/,
 * and gives byte-identical output for the same input. See docs/PLAN.md §5.
 */
import { readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { AccessSchema } from '../../src/content/schema/access';
import { IdsLockSchema } from '../../src/content/schema/idsLock';
import { buildBooks } from './books/buildBooks';
import { type BuildContext, createContext, LOCK_FILE } from './context';
import { buildEngines } from './fiqh/buildEngines';
import { buildFiqhExcel } from './fiqh/buildFiqhExcel';
import { buildFiqhHtml } from './fiqh/buildFiqhHtml';
import { buildDb } from './db/buildDb';
import { findStaleFiles, sha256File, writeManifest } from './lib/manifest';
import { buildPages } from './pages/buildPages';
import { CONTENT_DIR, ROOT, SOURCES } from './paths';
import { buildReview } from './review/buildReview';
import { buildTests } from './tests/buildTests';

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
const STEPS: BuildStep[] = [
  accessStep,
  { name: 'books', run: buildBooks },
  { name: 'pages', run: buildPages },
  { name: 'tests', run: buildTests },
  { name: 'fiqh (spreadsheets)', run: buildFiqhExcel },
  { name: 'fiqh (quiz apps)', run: buildFiqhHtml },
  { name: 'fiqh (question engines)', run: buildEngines },
];

export async function build(contentDir: string = CONTENT_DIR): Promise<void> {
  const ctx = createContext(contentDir);
  const { writer, counts, sources } = ctx;

  for (const step of STEPS) {
    console.log(`content:build — ${step.name}`);
    await step.run(ctx);
  }

  // The lock and the reports are written last, after every step has finished without unclear IDs.
  writer.writeJson(LOCK_FILE, IdsLockSchema.parse(ctx.lock));
  writer.writeJson('_review/reports.json', ctx.reports);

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
  console.log(`content:build — manifest written, contentVersion ${manifest.contentVersion}`);

  // Stage 2: content.db, from content/ only.
  const db = buildDb(writer.dir, join(writer.dir, 'content.db'));
  console.log(`content:build — content.db ${(db.bytes / 1024 / 1024).toFixed(1)} MB`);

  // Proofreading pages (git-ignored), from the content and this build's reports.
  const pages = buildReview(writer, ctx.reports);
  console.log(`content:build — ${pages.length} proofreading pages: content/_review/index.html`);
}

if (require.main === module) {
  build().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
