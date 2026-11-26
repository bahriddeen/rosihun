import type { DocxBlock } from '../../lib/readDocx';
import { parseQuestionBook } from '../parseQuestionBook';

const b = (text: string, style: string | null = null, inTable = false): DocxBlock => ({
  style,
  inlines: [{ kind: 'text', text, bold: false }],
  inTable,
});

const PASSAGE = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
const COMMENTARY = 'وَهُوَ رُبُعُ الرَّأْسِ';

function turkishBook(): DocxBlock[] {
  return [
    b("Muhtasaru'l-Kudûrî Soruları", 'KonuBal'),
    b('1'),
    b("Kitâbü't-Tahâre – Kitâbü's-Salât (Namaz)"),
    b("Kitâbü't-Tahâre", 'Balk1'),
    b('Abdestin Farzları', 'Balk2'),
    b('1. Başı meshetmede farz olan miktar nedir?'),
    b('A) Başın tamamını kaplamak'),
    b('B) Üç parmak miktarı'),
    b('C) Nâsiye (başın dörtte biri) miktarı'),
    b('D) Bir parmak miktarı'),
    b('İlgili Metin'),
    b(PASSAGE),
    b('Şerhi (el-Cevhere en-Neyyire)'),
    b(COMMENTARY),
    b('ikinci paragraf'),
    b("Kitâbü's-Salât (Namaz)", 'Balk1'),
    b('2. Hangisi namazın farzıdır?'),
    b('A) Kıraat'),
    b('B) Hepsi'),
    b('C) Kunut'),
    b('D) Tadil'),
    b('İlgili Metin'),
    b('نص'),
    b('Şerhi (el-Cevhere en-Neyyire)'),
    b('شرح'),
    b('Cevap Anahtarı', 'Balk1'),
    b('1 - C', null, true),
    b('2 - B', null, true),
  ];
}

describe('parseQuestionBook', () => {
  it('reads topics, sections, a question, its 4 options, passage, commentary and answer', () => {
    const book = parseQuestionBook(turkishBook(), 'tr', 'test.docx');
    expect(book.topics).toEqual([
      { title: "Kitâbü't-Tahâre", sections: ['Abdestin Farzları'] },
      { title: "Kitâbü's-Salât (Namaz)", sections: [] },
    ]);
    expect(book.questions[0]).toEqual({
      number: 1,
      topicIndex: 0,
      sectionIndex: 0,
      text: 'Başı meshetmede farz olan miktar nedir?',
      options: [
        'Başın tamamını kaplamak',
        'Üç parmak miktarı',
        'Nâsiye (başın dörtte biri) miktarı',
        'Bir parmak miktarı',
      ],
      answer: 2,
      passage: PASSAGE,
      commentary: `${COMMENTARY}\nikinci paragraf`,
    });
    expect(book.questions[1]).toMatchObject({
      number: 2,
      topicIndex: 1,
      sectionIndex: null,
      answer: 1,
    });
  });

  it('reads Arabic numbering, Arabic option letters and the Arabic key', () => {
    const book = parseQuestionBook(
      [
        b('أَسْئِلَةُ مُخْتَصَرِ الْقُدُورِيِّ', 'KonuBal'),
        b('كِتَابُ الطَّهَارَةِ', 'Balk1'),
        b('١. مَا الْمِقْدَارُ الْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ؟'),
        b('أ) اسْتِيعَابُ الرَّأْسِ كُلِّهِ'),
        b('ب) مِقْدَارُ ثَلَاثِ أَصَابِعَ'),
        b('ج) مِقْدَارُ النَّاصِيَةِ'),
        b('د) مِقْدَارُ إِصْبَعٍ وَاحِدٍ'),
        b('İlgili Metin'),
        b(PASSAGE),
        b('Şerhi (el-Cevhere en-Neyyire)'),
        b(COMMENTARY),
        b('مِفْتَاحُ الْإِجَابَاتِ', 'Balk1'),
        b('١ - ج', null, true),
      ],
      'ar',
      'test.docx',
    );
    expect(book.questions[0]).toMatchObject({
      number: 1,
      text: 'مَا الْمِقْدَارُ الْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ؟',
      answer: 2,
    });
    expect(book.questions[0]?.options[2]).toBe('مِقْدَارُ النَّاصِيَةِ');
  });

  it('throws on an unexpected line, naming the file and block', () => {
    const blocks = turkishBook();
    blocks.splice(7, 0, b('bu satır beklenmiyor'));
    expect(() => parseQuestionBook(blocks, 'tr', 'test.docx')).toThrow(
      /test\.docx block 7.*bu satır beklenmiyor/,
    );
  });

  it('throws when an option is missing', () => {
    const blocks = turkishBook().filter(
      (x) => x.inlines[0]?.kind === 'text' && x.inlines[0].text !== 'D) Bir parmak miktarı',
    );
    expect(() => parseQuestionBook(blocks, 'tr', 'test.docx')).toThrow(/question 1/);
  });

  it('throws when questions are not numbered in order', () => {
    const blocks = turkishBook().map((x) =>
      x.inlines[0]?.kind === 'text' && x.inlines[0].text.startsWith('2. ')
        ? b('3. Hangisi namazın farzıdır?')
        : x,
    );
    expect(() => parseQuestionBook(blocks, 'tr', 'test.docx')).toThrow(/expected question 2/);
  });

  it('throws when a question has no answer in the key', () => {
    const blocks = turkishBook().slice(0, -1);
    expect(() => parseQuestionBook(blocks, 'tr', 'test.docx')).toThrow(/no answer for question 2/);
  });
});
