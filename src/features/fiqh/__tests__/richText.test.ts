import { markArabic, plainText, toRichText } from '../richText';

describe('toRichText', () => {
  it('marks bold and Arabic parts and keeps the rest as plain text', () => {
    expect(
      toRichText('Sâime <b>111 devenin</b> zekâtı? <span class="ar">«السائمة»</span>', 'tr'),
    ).toEqual([
      { text: 'Sâime ' },
      { text: '111 devenin', bold: true },
      { text: ' zekâtı? ' },
      { text: '«السائمة»', arabic: true },
    ]);
  });

  it("marks the fitr questions' family picture as a figure", () => {
    expect(toRichText('<div class="fam">👨 👩 🧑</div>Zengin bir baba', 'tr')).toEqual([
      { text: '👨 👩 🧑', figure: true },
      { text: 'Zengin bir baba' },
    ]);
  });

  it('decodes entities and turns <br> into a line break', () => {
    expect(toRichText('a &amp; b<br>c &quot;d&quot; &#39;e&#39;&nbsp;f', 'tr')).toEqual([
      { text: 'a & b\nc "d" \'e\' f' },
    ]);
  });

  it('converts Uzbek to the new letters, but never touches Arabic parts', () => {
    expect(
      toRichText('<b>111 ta tuya</b>ning zakoti qancha? <span class="ar">شَيْء</span>', 'uz'),
    ).toEqual([
      { text: '111 ta tuya', bold: true },
      { text: 'ning zakoti qança? ' },
      { text: 'شَيْء', arabic: true },
    ]);
  });

  it('drops unknown tags but keeps their text', () => {
    expect(toRichText('<i>a</i> <u>b</u>', 'tr')).toEqual([{ text: 'a b' }]);
  });
});

describe('plainText', () => {
  it('joins the parts', () => {
    expect(plainText([{ text: 'a ' }, { text: 'b', bold: true }])).toBe('a b');
  });
});

describe('markArabic', () => {
  it('marks Arabic words (with the spaces between them) in plain text', () => {
    expect(markArabic('الفقير (faqir) kim?')).toEqual([
      { text: 'الفقير', arabic: true },
      { text: ' (faqir) kim?' },
    ]);
    expect(markArabic('Kim: من هو الفقير؟ — javob')).toEqual([
      { text: 'Kim: ' },
      { text: 'من هو الفقير؟', arabic: true },
      { text: ' — javob' },
    ]);
  });

  it('leaves text without Arabic as one plain part', () => {
    expect(markArabic('Heç narsasi yöq kişi')).toEqual([{ text: 'Heç narsasi yöq kişi' }]);
    expect(markArabic('')).toEqual([]);
  });
});
