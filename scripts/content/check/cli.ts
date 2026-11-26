/** `npm run content:check` — prints every content problem and fails (exit code 1) if there is any. */
import { CONTENT_DIR } from '../paths';
import { checkContent } from './checkContent';

try {
  const started = Date.now();
  const { issues, emoji } = checkContent(CONTENT_DIR);
  if (emoji.length > 0) {
    console.log(
      `content:check — emoji in the content (the phone's emoji font draws them): ${emoji.join(' ')}`,
    );
  }
  for (const issue of issues) console.error(`✗ ${issue.file}: ${issue.message}`);
  if (issues.length > 0) {
    console.error(`content:check — ${issues.length} problem(s)`);
    process.exit(1);
  }
  console.log(`content:check — OK (${((Date.now() - started) / 1000).toFixed(1)} s)`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
