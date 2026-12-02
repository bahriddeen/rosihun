import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildDb } from '../../scripts/content/db/buildDb';
import { writeFixtureContent } from '../../scripts/content/db/fixture';
import { openNodeContentDb } from '../../scripts/content/db/nodeContentDb';

/**
 * The Phase 1 fixture content (three books, a few chapters, questions, fiqh items) built into a real
 * content.db in a temporary folder and opened with Node's SQLite. Call once per test file, at the top,
 * and close it in `afterAll`.
 */
export function fixtureContentDb() {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-fixture-')), 'content');
  writeFixtureContent(dir);
  const file = join(dir, 'content.db');
  buildDb(dir, file);
  return openNodeContentDb(file);
}
