import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { getAboutHtml } from '@/content/queries';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { aboutParts, htmlToBlocks } from '../htmlBlocks';

/** The shape of content/pages/about.*.md once rendered (shortened). */
const PAGE = [
  '<p>الحَمْدُ لِلَّهِ وَالصَّلَاةُ وَالسَّلَامُ</p>',
  '<p>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>',
  '<h1>Biz kimmiz?</h1>',
  '<p>ROSIHUN.APP &amp; IRŞOD – <strong>platforma</strong>.</p>',
  '<h2>Maqsadlarimiz</h2>',
  '<p>Mumtoz matnlar.</p>',
  '<h3>Fiqh</h3>',
  '<p>al-Viqoya — Tojuş-şaria</p>',
  '<ul><li>Bir</li></ul>',
  '<h2>Aloqa</h2>',
  '<p>Biz bilan boğlaning.</p>',
  '<p>E-poçta: rosihun.app@gmail.com<br>\nInstagram: /irshodmadrasasi</p>',
  '<p><strong>وَقُلِ اعْمَلُوا فَسَيَرَى اللَّهُ عَمَلَكُمْ</strong></p>',
  '<p>«Ayting: “Amal qilinglar!”». (Tavba surasi, 105-oyat)</p>',
].join('\n');

describe('htmlToBlocks', () => {
  const blocks = htmlToBlocks(PAGE);

  test('keeps the heading levels, paragraphs and list items in order', () => {
    expect(blocks.map((block) => block.kind)).toEqual([
      'p',
      'p',
      'h1',
      'p',
      'h2',
      'p',
      'h3',
      'p',
      'li',
      'h2',
      'p',
      'p',
      'p',
      'p',
    ]);
    expect(blocks[2]).toEqual({ kind: 'h1', text: 'Biz kimmiz?', arabic: false });
    expect(blocks[8]).toEqual({ kind: 'li', text: 'Bir', arabic: false });
  });

  test('marks the Bismillah and the verse Arabic, by their script', () => {
    expect(blocks[1]).toEqual({
      kind: 'p',
      text: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
      arabic: true,
    });
    expect(blocks[12]?.arabic).toBe(true);
    expect(blocks[13]?.arabic).toBe(false);
  });

  test('plain text: tags dropped, entities decoded, <br> becomes a line break', () => {
    expect(blocks[3]?.text).toBe('ROSIHUN.APP & IRŞOD – platforma.');
    expect(blocks[11]?.text).toBe('E-poçta: rosihun.app@gmail.com\nInstagram: /irshodmadrasasi');
  });
});

describe('aboutParts', () => {
  test('splits the page into opening, title, body, contacts and closing', () => {
    const parts = aboutParts(htmlToBlocks(PAGE));
    expect(parts.opening.map((block) => block.text)).toEqual([
      'الحَمْدُ لِلَّهِ وَالصَّلَاةُ وَالسَّلَامُ',
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    ]);
    expect(parts.title).toBe('Biz kimmiz?');
    expect(parts.body[0]?.text).toBe('ROSIHUN.APP & IRŞOD – platforma.');
    expect(parts.body[parts.body.length - 1]?.text).toBe('Biz bilan boğlaning.');
    expect(parts.contacts).toEqual({
      email: 'rosihun.app@gmail.com',
      instagram: 'irshodmadrasasi',
    });
    expect(parts.closing.map((block) => block.arabic)).toEqual([true, false]);
  });

  test('a page without contacts keeps everything in the body', () => {
    const parts = aboutParts(htmlToBlocks('<h1>من نحن؟</h1><p>نص.</p>'));
    expect(parts).toEqual({
      opening: [],
      title: 'من نحن؟',
      body: [{ kind: 'p', text: 'نص.', arabic: true }],
      contacts: { email: null, instagram: null },
      closing: [],
    });
  });

  test('the Instagram handle also comes from a full address', () => {
    const parts = aboutParts(
      htmlToBlocks('<h1>t</h1><p>البريد: a.b@c.com<br>إنستغرام: instagram.com/irshodmadrasasi</p>'),
    );
    expect(parts.contacts).toEqual({ email: 'a.b@c.com', instagram: 'irshodmadrasasi' });
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('the real About pages', () => {
  const db = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => db?.close());

  test.each(['uz', 'tr', 'ar'] as const)(
    '%s: title, Bismillah, contacts and closing verse',
    async (lang) => {
      if (db === null) throw new Error('no content.db');
      const html = await getAboutHtml(db, lang);
      if (html === null) throw new Error(`no About page in ${lang}`);
      const parts = aboutParts(htmlToBlocks(html));
      expect(parts.title).toBeTruthy();
      expect(parts.opening.some((block) => block.text.includes('بِسْمِ'))).toBe(true);
      expect(parts.contacts).toEqual({
        email: 'rosihun.app@gmail.com',
        instagram: 'irshodmadrasasi',
      });
      expect(parts.closing[0]?.text).toContain('وَقُلِ اعْمَلُوا');
    },
  );
});
