import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import ar from '../../src/lib/i18n/locales/ar.json';
import tr from '../../src/lib/i18n/locales/tr.json';
import uz from '../../src/lib/i18n/locales/uz.json';
import { buildSheet } from './sheet';

const out = join(__dirname, '../../docs/translations/proofreading.md');
mkdirSync(join(out, '..'), { recursive: true });
writeFileSync(out, buildSheet(uz, tr, ar));
console.log(`Wrote ${out}`);
