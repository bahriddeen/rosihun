import { htmlToText, mergeRefPages, parseRefHtml } from '../refTables';

describe('htmlToText', () => {
  it('drops tags, turns <br> into line breaks and decodes entities', () => {
    expect(
      htmlToText(
        '<span class="ar">الفقير</span> (fakîr) <b>kimdir</b>?<br>a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;&nbsp;f',
      ),
    ).toBe('الفقير (fakîr) kimdir?\na & b <c> "d" \'e\' f');
  });

  it('decodes numeric entities and refuses unknown named ones', () => {
    expect(htmlToText('&#1575;&#x628;')).toBe('اب');
    expect(() => htmlToText('&bogus;')).toThrow(/bogus/);
  });
});

const ZAKAT_LIKE = `<h2>Özet tablolar</h2><p class="muted">Şart: <b>sâime</b>.</p>
<h3>Deve <span class="ar">الإبل</span></h3><table><tr><th>Adet</th><th>Verilecek</th></tr>
<tr><td>5–9</td><td>1 koyun</td></tr><tr><td>10–14</td><td>2 koyun</td></tr></table>
<div class="note">200'den sonra yeniden başlar.</div>
<h3>Hilal</h3><table><tr><th></th><th>Hava kapalı</th></tr><tr><td>Ramazan</td><td>Tek kişi</td></tr></table>`;

const NAJASAT_LIKE = `<h2>Necâsetler</h2><div class="note"><b>Mugallaza:</b> tanım.<br>Örnekler: a, b.</div>
<div style="overflow-x:auto"><table><tr><th>Konu</th><th>Ebû Hanîfe</th></tr>
<tr><td>🐑💧 <b>Sidik</b></td><td>Necis</td></tr></table></div>`;

describe('parseRefHtml', () => {
  it('reads the title, the intro and each titled table with its notes', () => {
    expect(parseRefHtml(ZAKAT_LIKE, 'zakat tr')).toEqual({
      title: 'Özet tablolar',
      intro: ['Şart: sâime.'],
      tables: [
        {
          title: 'Deve الإبل',
          header: ['Adet', 'Verilecek'],
          rows: [
            ['5–9', '1 koyun'],
            ['10–14', '2 koyun'],
          ],
          notes: ["200'den sonra yeniden başlar."],
        },
        { title: 'Hilal', header: ['', 'Hava kapalı'], rows: [['Ramazan', 'Tek kişi']], notes: [] },
      ],
    });
  });

  it('puts notes before the first table in the intro, and allows an untitled table', () => {
    expect(parseRefHtml(NAJASAT_LIKE, 'najasat tr')).toEqual({
      title: 'Necâsetler',
      intro: ['Mugallaza: tanım.\nÖrnekler: a, b.'],
      tables: [
        { title: null, header: ['Konu', 'Ebû Hanîfe'], rows: [['🐑💧 Sidik', 'Necis']], notes: [] },
      ],
    });
  });

  it('refuses merged cells, which the format cannot hold', () => {
    expect(() =>
      parseRefHtml('<h2>t</h2><table><tr><td colspan="2">x</td></tr></table>', 'x'),
    ).toThrow(/colspan/);
  });
});

describe('mergeRefPages', () => {
  const page = (lang: string) => parseRefHtml(ZAKAT_LIKE.replace('Deve', `Deve-${lang}`), lang);

  it('joins the three language versions cell by cell', () => {
    const merged = mergeRefPages(
      { uz: page('uz'), tr: page('tr'), ar: page('ar') },
      'zakat tables',
    );
    expect(merged.tables[0]?.title).toEqual({
      uz: 'Deve-uz الإبل',
      tr: 'Deve-tr الإبل',
      ar: 'Deve-ar الإبل',
    });
    expect(merged.tables[0]?.rows[1]).toEqual([
      { uz: '10–14', tr: '10–14', ar: '10–14' },
      { uz: '2 koyun', tr: '2 koyun', ar: '2 koyun' },
    ]);
    expect(merged.tables[1]?.header?.[0]).toEqual({ uz: '', tr: '', ar: '' });
  });

  it('throws when a table has a different shape in one language', () => {
    const short = parseRefHtml(
      ZAKAT_LIKE.replace('<tr><td>10–14</td><td>2 koyun</td></tr>', ''),
      'ar',
    );
    expect(() =>
      mergeRefPages({ uz: page('uz'), tr: page('tr'), ar: short }, 'zakat tables'),
    ).toThrow(/zakat tables: table 1.*rows/);
  });

  it('throws when a cell is empty in only some languages', () => {
    const blank = parseRefHtml(ZAKAT_LIKE.replace('<td>1 koyun</td>', '<td></td>'), 'ar');
    expect(() =>
      mergeRefPages({ uz: page('uz'), tr: page('tr'), ar: blank }, 'zakat tables'),
    ).toThrow(/empty/);
  });
});
