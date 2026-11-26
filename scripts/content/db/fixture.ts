import type { Book } from '../../../src/content/schema/book';
import type { FiqhFlashcard, FiqhQuestion, FiqhTables } from '../../../src/content/schema/fiqh';
import type { Question, Topic } from '../../../src/content/schema/tests';
import { chapterMarkdown } from '../books/toMarkdown';
import { createWriter } from '../lib/writeOutput';

/**
 * A small but complete content/ folder for tests of the database build and of the app's queries.
 * Every file passes its schema.
 */

const loc = (uz: string, tr: string, ar: string) => ({ uz, tr, ar });
export const FIXTURE_PARAGRAPH = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
export const FIXTURE_CONTENT_VERSION = '0123456789abcdef';

function book(id: 'quduri' | 'lubab', title: string, paragraphs: number): Book {
  return {
    id,
    titles: loc(`${id} uz`, `${id} tr`, title),
    authors: loc('muallif', 'yazar', 'المؤلف'),
    source: [],
    chapters: [
      {
        id: `${id}-k01-1`,
        kitabId: `${id}-k01`,
        key: 'k01-1',
        kitabIndex: 1,
        part: 1,
        partCount: 1,
        title: 'كِتَابُ الطَّهَارَةِ',
        subtitle: null,
        paragraphCount: paragraphs,
        charCount: 100,
      },
    ],
  };
}

const question: Question = {
  id: 'qd-0001',
  volume: 1,
  number: 1,
  topicId: 'quduri-k01',
  sectionId: null,
  text: loc(
    'Boşga mash tortişda farz miqdor qança?',
    'Başı meshetmede farz olan miktar nedir?',
    'مَا الْمِقْدَارُ الْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ؟',
  ),
  options: {
    uz: ['Hammasi', 'Uç barmoq', 'Nosiya', 'Bir barmoq'],
    tr: ['Tamamı', 'Üç parmak', 'Nâsiye', 'Bir parmak'],
    ar: ['كُلُّهُ', 'ثَلَاثُ أَصَابِعَ', 'النَّاصِيَةُ', 'إِصْبَعٌ'],
  },
  answer: 2,
  shuffle: true,
  passage: {
    text: FIXTURE_PARAGRAPH,
    link: { chapterId: 'quduri-k01-1', paragraphIds: ['quduri-k01-p0003'] },
  },
  commentary: { text: 'وَهُوَ رُبُعُ الرَّأْسِ', link: null },
};

const topic: Topic = {
  id: 'quduri-k01',
  order: 1,
  volume: 1,
  titles: loc('Tahorat kitobi', "Kitâbü't-Tahâre", 'كِتَابُ الطَّهَارَةِ'),
  sections: [],
  questionCount: 1,
};

const fiqhQuestion: FiqhQuestion = {
  id: 'zakat-question-001',
  number: 1,
  topic: loc('Kimlarga beriladi', 'Kimlere verilir', 'مصارف الزكاة'),
  text: loc('Faqir kim?', 'Fakîr kimdir?', 'من هو الفقير؟'),
  options: { uz: ['a', 'b', 'c', 'd'], tr: ['a', 'b', 'c', 'd'], ar: ['أ', 'ب', 'ج', 'د'] },
  answer: 2,
  explanation: loc('izoh', 'açıklama', 'الشرح'),
};

const flashcard: FiqhFlashcard = {
  id: 'zakat-flashcard-001',
  number: 1,
  topic: loc('Kimlarga beriladi', 'Kimlere verilir', 'مصارف الزكاة'),
  front: loc('Faqir kim?', 'Fakîr kimdir?', 'من هو الفقير؟'),
  back: loc('Oz moli bor', 'Az malı olan', 'من له أدنى شيء'),
  explanation: loc('izoh', 'açıklama', 'الشرح'),
};

const tables: FiqhTables = {
  chapter: 'zakat',
  title: loc('Qisqa jadvallar', 'Özet tablolar', 'جداول مختصرة'),
  intro: [],
  tables: [
    {
      id: 'zakat-table-01',
      title: loc('Tuya', 'Deve', 'الإبل'),
      header: [loc('Soni', 'Adet', 'العدد'), loc('Beriladi', 'Verilecek', 'الواجب')],
      rows: [[loc('5–9', '5–9', '٥–٩'), loc('1 qöy', '1 koyun', 'شاة')]],
      notes: [],
    },
  ],
};

/** Writes the fixture into `contentDir` (which must not exist yet or be empty). */
export function writeFixtureContent(contentDir: string): void {
  const writer = createWriter(contentDir);
  writer.writeJson('manifest.json', {
    schemaVersion: 1,
    contentVersion: FIXTURE_CONTENT_VERSION,
    sources: {},
    counts: {},
  });
  writer.writeJson('access.json', {
    books: { quduri: 'free', jawhara: 'premium', lubab: 'premium' },
    testVolumes: { '1': 'free', '2': 'premium', '3': 'premium', '4': 'premium' },
    fiqh: { zakat: 'free', najasat: 'premium', fasting: 'premium' },
  });
  writer.writeJson('resources-tab.json', {
    flashcardDecks: [{ chapter: 'zakat', count: 1 }],
    tables: [{ chapter: 'zakat', tableId: 'zakat-table-01' }],
  });
  writer.writeJson('books/quduri/book.json', book('quduri', 'مختصر القدوري', 3));
  writer.writeText(
    'books/quduri/chapters/k01-1.md',
    chapterMarkdown({
      id: 'quduri-k01-1',
      title: 'كِتَابُ الطَّهَارَةِ',
      blocks: [
        {
          id: 'quduri-k01-p0001',
          kind: 'h1',
          inlines: [{ kind: 'text', text: 'كِتَابُ الطَّهَارَةِ', bold: false }],
        },
        {
          id: 'quduri-k01-p0002',
          kind: 'h2',
          inlines: [{ kind: 'text', text: 'فَرْضُ الْوُضُوءِ', bold: false }],
        },
        {
          id: 'quduri-k01-p0003',
          kind: 'p',
          inlines: [{ kind: 'text', text: FIXTURE_PARAGRAPH, bold: false }],
        },
      ],
    }),
  );
  writer.writeJson('books/lubab/book.json', book('lubab', 'اللباب في شرح الكتاب', 1));
  writer.writeText(
    'books/lubab/chapters/k01-1.md',
    chapterMarkdown({
      id: 'lubab-k01-1',
      title: 'كِتَابُ الطَّهَارَةِ',
      blocks: [
        {
          id: 'lubab-k01-p0001',
          kind: 'h1',
          inlines: [{ kind: 'text', text: 'كِتَابُ الطَّهَارَةِ', bold: false }],
        },
      ],
    }),
  );
  writer.writeJson('tests/quduri/topics.json', [topic]);
  writer.writeJson('tests/quduri/questions.json', [question]);
  writer.writeJson('fiqh/zakat/questions.json', [fiqhQuestion]);
  writer.writeJson('fiqh/zakat/flashcards.json', [flashcard]);
  writer.writeJson('fiqh/zakat/tables.json', tables);
  writer.writeText('pages/about.uz.md', '# Biz kimmiz?\n\nMatn.');
  writer.writeText('pages/about.tr.md', '# Biz Kimiz?\n\nMetin.');
  writer.writeText('pages/about.ar.md', '# من نحن؟\n\nنص ﴿قُوا أَنْفُسَكُمْ﴾.');
}
