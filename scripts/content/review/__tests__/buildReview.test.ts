import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BuildReports } from '../../context';
import { writeFixtureContent } from '../../db/fixture';
import { createWriter } from '../../lib/writeOutput';
import { buildReview } from '../buildReview';
import { escapeHtml } from '../template';

const reports: BuildReports = {
  ids: [{ scope: 'quduri:questions', added: ['qd-0001'], changed: [], removed: [], unclear: [] }],
  uzbekChanges: [
    { where: 'qd-0001', from: 'qancha', to: 'qança' },
    { where: 'qd-0002', from: 'qancha', to: 'qança' },
  ],
  uzbekDoubts: [{ where: 'qd-0001', word: 'moʼmin' }],
  links: [{ questionId: 'qd-0001', kind: 'commentary', text: 'وَهُوَ رُبُعُ الرَّأْسِ' }],
  notes: [
    'zakat table 1 (ar): the Arabic camel table has no header row — filled in by the build, please confirm: العدد | الواجب',
    'fasting table 4 (uz): the Uzbek table has no header row — filled in by the build, please confirm: Kishi | Hukm',
    'najasat table 1 (ar): the Arabic table has no header row — filled in by the build, confirmed by the owner on 26 Nov 2026: المسألة | الحكم',
  ],
};

describe('buildReview', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'rosihun-review-')), 'content');
  writeFixtureContent(dir);
  const written = buildReview(createWriter(dir), reports);
  const page = (name: string) => readFileSync(join(dir, '_review', name), 'utf8');

  it('writes an index that links every other page', () => {
    const index = page('index.html');
    const others = written.filter((name) => name !== 'index.html');
    expect(others).toEqual(
      expect.arrayContaining(['book-quduri-k01-1.html', 'questions-v1.html', 'tables.html', 'uzbek.html', 'links.html', 'ids.html']),
    );
    for (const name of others) expect(index).toContain(`href="${name}"`);
  });

  it('lists the things to confirm on the index, keeping Arabic in order inside English text', () => {
    const index = page('index.html');
    expect(index).toContain('<b>Zakat table 1, Arabic header:</b>');
    expect(index).toContain('<bdi lang="ar" dir="rtl">العدد | الواجب</bdi>');
  });

  it('lists confirmed headers and the owner\'s decisions under Decided, not under Please confirm', () => {
    const index = page('index.html');
    const decided = index.slice(index.indexOf('<h2>Decided</h2>'));
    expect(decided).toContain('<bdi lang="ar" dir="rtl">المسألة | الحكم</bdi>');
    expect(decided).toContain('söm in Uzbek');
    const toConfirm = index.slice(index.indexOf('<h2>Please confirm</h2>'), index.indexOf('<h2>Decided</h2>'));
    expect(toConfirm).not.toContain('المسألة');
  });

  it('shows filled-in Uzbek words as the app shows them, in the new letters', () => {
    expect(page('index.html')).toContain('<bdi lang="uz" dir="ltr">Kişi | Hukm</bdi>');
  });

  it('shows each question in three languages side by side, with the right option marked', () => {
    const questions = page('questions-v1.html');
    expect(questions).toContain('Başı meshetmede farz olan miktar nedir?');
    expect(questions).toContain('Boşga maş tortişda farz miqdor qança?');
    expect(questions).toContain('مَا الْمِقْدَارُ الْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ؟');
    expect(questions.match(/<li class="right">/g)).toHaveLength(3);
    expect(questions).toMatch(/<li class="right">[^<]*<b>[^<]*<\/b>\s*Nâsiye/);
  });

  it('says whether each passage was found in the book', () => {
    const questions = page('questions-v1.html');
    expect(questions).toContain('quduri-k01-p0003');
    expect(questions).toContain("<b>!</b> Teachers' answer (not in the book)");
  });

  it("shows book chapters right to left with their paragraphs' IDs", () => {
    const book = page('book-quduri-k01-1.html');
    expect(book).toContain('dir="rtl"');
    expect(book).toContain('id="quduri-k01-p0003"');
  });

  it('lists the Uzbek word changes with their counts, and the words to check', () => {
    const uzbek = page('uzbek.html');
    expect(uzbek).toMatch(/qancha[\s\S]*qança[\s\S]*>2</);
    expect(uzbek).toContain('moʼmin');
  });

  it('lists the passages that could not be linked', () => {
    expect(page('links.html')).toContain('qd-0001');
  });

  it('works in light and dark mode with the app colours', () => {
    const index = page('index.html');
    expect(index).toContain('--bg: #FAF7F0;');
    expect(index).toMatch(/@media \(prefers-color-scheme: dark\) \{ :root:not\(\[data-theme="light"\]\) \{ --bg: #111514;/);
  });
});

describe('escapeHtml', () => {
  it('escapes text so content can never become markup', () => {
    expect(escapeHtml('<b>"a" & \'b\'</b>')).toBe('&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;');
  });
});
