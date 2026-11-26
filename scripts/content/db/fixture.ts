import type { Book } from '../../../src/content/schema/book';
import type {
  FiqhChapter,
  FiqhFlashcard,
  FiqhQuestion,
  FiqhTables,
} from '../../../src/content/schema/fiqh';
import type { Question, Topic } from '../../../src/content/schema/tests';
import { chapterMarkdown } from '../books/toMarkdown';
import { assignIds, emptyLock } from '../lib/ids';
import { computeContentVersion } from '../lib/manifest';
import { createWriter } from '../lib/writeOutput';

/**
 * A small but complete content/ folder for tests of the database build, of `content:check` and of the
 * app's queries: all three books, the Quduri tests and the three fiqh chapters, one item each, with a
 * matching ID lock and a manifest whose content version is correct. Every file passes its schema.
 */

const loc = (uz: string, tr: string, ar: string) => ({ uz, tr, ar });
export const FIXTURE_PARAGRAPH = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
const KITAB_TITLE = 'كِتَابُ الطَّهَارَةِ';
const BOOK_PARAGRAPHS: Record<'quduri' | 'jawhara' | 'lubab', string[]> = {
  quduri: [KITAB_TITLE, 'فَرْضُ الْوُضُوءِ', FIXTURE_PARAGRAPH],
  jawhara: [KITAB_TITLE],
  lubab: [KITAB_TITLE],
};
const BOOK_TITLES = {
  quduri: 'مختصر القدوري',
  jawhara: 'الجوهرة النيرة',
  lubab: 'اللباب في شرح الكتاب',
};
const FIQH_CHAPTERS: readonly FiqhChapter[] = ['zakat', 'najasat', 'fasting'];

function book(id: keyof typeof BOOK_PARAGRAPHS): Book {
  return {
    id,
    titles: loc(`${id} uz`, `${id} tr`, BOOK_TITLES[id]),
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
        title: KITAB_TITLE,
        subtitle: null,
        paragraphCount: BOOK_PARAGRAPHS[id].length,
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
    'Boşga maş tortişda farz miqdor qança?',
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
  titles: loc('Tahorat kitobi', "Kitâbü't-Tahâre", KITAB_TITLE),
  sections: [],
  questionCount: 1,
};

const fiqhQuestion = (chapter: FiqhChapter): FiqhQuestion => ({
  id: `${chapter}-question-001`,
  number: 1,
  topic: loc('Mavzu', 'Konu', 'الموضوع'),
  text: loc(`${chapter}: savol?`, `${chapter}: soru?`, `سؤال ${chapter}؟`),
  options: { uz: ['a', 'b', 'c', 'd'], tr: ['a', 'b', 'c', 'd'], ar: ['أ', 'ب', 'ج', 'د'] },
  answer: 2,
  explanation: loc('izoh', 'açıklama', 'الشرح'),
});

const flashcard = (chapter: FiqhChapter): FiqhFlashcard => ({
  id: `${chapter}-flashcard-001`,
  number: 1,
  topic: loc('Mavzu', 'Konu', 'الموضوع'),
  front: loc(`${chapter}: old`, `${chapter}: ön`, `وجه ${chapter}`),
  back: loc('Orqa', 'Arka', 'الظهر'),
  explanation: loc('izoh', 'açıklama', 'الشرح'),
});

const tables = (chapter: FiqhChapter): FiqhTables => ({
  chapter,
  title: loc('Qisqa jadvallar', 'Özet tablolar', 'جداول مختصرة'),
  intro: [],
  tables: [
    {
      id: `${chapter}-table-01`,
      title: loc('Tuya', 'Deve', `الإبل ${chapter}`),
      header: [loc('Soni', 'Adet', 'العدد'), loc('Beriladi', 'Verilecek', 'الواجب')],
      rows: [[loc('5–9', '5–9', '٥–٩'), loc('1 qöy', '1 koyun', 'شاة')]],
      notes: [],
    },
  ],
});

/** The ID lock the build would have written for this content. */
function fixtureLock() {
  const lock = emptyLock();
  const assign = (
    scope: string,
    makeId: (n: number) => string,
    texts: string[],
    expected: string[],
  ) => {
    const { ids } = assignIds(lock, scope, makeId, texts);
    if (JSON.stringify(ids) !== JSON.stringify(expected))
      throw new Error(`fixture IDs out of step in ${scope}`);
  };
  for (const id of Object.keys(BOOK_PARAGRAPHS) as (keyof typeof BOOK_PARAGRAPHS)[]) {
    assign(
      `${id}:chapters`,
      (n) => `${id}-k${String(n).padStart(2, '0')}`,
      [KITAB_TITLE],
      [`${id}-k01`],
    );
    const paragraphs = BOOK_PARAGRAPHS[id];
    const paraId = (n: number) => `${id}-k01-p${String(n).padStart(4, '0')}`;
    assign(
      `${id}-k01:paras`,
      paraId,
      paragraphs,
      paragraphs.map((_, i) => paraId(i + 1)),
    );
  }
  assign(
    'quduri:questions',
    (n) => `qd-${String(n).padStart(4, '0')}`,
    [[question.text.ar, ...question.options.ar].join(' | ')],
    ['qd-0001'],
  );
  for (const chapter of FIQH_CHAPTERS) {
    const q = fiqhQuestion(chapter);
    const pad3 = (n: number) => String(n).padStart(3, '0');
    assign(
      `${chapter}:question`,
      (n) => `${chapter}-question-${pad3(n)}`,
      [`${q.text.ar} | ${q.options.ar.join(' | ')}`],
      [q.id],
    );
    assign(
      `${chapter}:flashcard`,
      (n) => `${chapter}-flashcard-${pad3(n)}`,
      [flashcard(chapter).front.ar],
      [`${chapter}-flashcard-001`],
    );
    const t = tables(chapter).tables[0];
    assign(
      `${chapter}:tables`,
      (n) => `${chapter}-table-${String(n).padStart(2, '0')}`,
      [t?.title?.ar ?? ''],
      [`${chapter}-table-01`],
    );
  }
  return lock;
}

/** Writes the fixture into `contentDir` (which must not exist yet or be empty). */
export function writeFixtureContent(contentDir: string): void {
  const writer = createWriter(contentDir);
  writer.writeJson('access.json', {
    books: { quduri: 'free', jawhara: 'premium', lubab: 'premium' },
    testVolumes: { '1': 'free', '2': 'premium', '3': 'premium', '4': 'premium' },
    fiqh: { zakat: 'free', najasat: 'premium', fasting: 'premium' },
  });
  writer.writeJson('resources-tab.json', {
    flashcardDecks: FIQH_CHAPTERS.map((chapter) => ({ chapter, count: 1 })),
    tables: FIQH_CHAPTERS.map((chapter) => ({ chapter, tableId: `${chapter}-table-01` })),
  });
  for (const id of Object.keys(BOOK_PARAGRAPHS) as (keyof typeof BOOK_PARAGRAPHS)[]) {
    writer.writeJson(`books/${id}/book.json`, book(id));
    writer.writeText(
      `books/${id}/chapters/k01-1.md`,
      chapterMarkdown({
        id: `${id}-k01-1`,
        title: KITAB_TITLE,
        blocks: BOOK_PARAGRAPHS[id].map((text, i) => ({
          id: `${id}-k01-p${String(i + 1).padStart(4, '0')}`,
          kind: i === 0 ? ('h1' as const) : i === 1 ? ('h2' as const) : ('p' as const),
          inlines: [{ kind: 'text' as const, text, bold: false }],
        })),
      }),
    );
  }
  writer.writeJson('tests/quduri/topics.json', [topic]);
  writer.writeJson('tests/quduri/questions.json', [question]);
  for (const chapter of FIQH_CHAPTERS) {
    writer.writeJson(`fiqh/${chapter}/questions.json`, [fiqhQuestion(chapter)]);
    writer.writeJson(`fiqh/${chapter}/flashcards.json`, [flashcard(chapter)]);
    writer.writeJson(`fiqh/${chapter}/tables.json`, tables(chapter));
  }
  writer.writeText('pages/about.uz.md', '# Biz kimmiz?\n\nMatn.');
  writer.writeText('pages/about.tr.md', '# Biz Kimiz?\n\nMetin.');
  writer.writeText('pages/about.ar.md', '# من نحن؟\n\nنص ﴿قُوا أَنْفُسَكُمْ﴾.');
  writer.writeJson('ids.lock.json', fixtureLock());
  // Last, so the content version covers every other file.
  writer.writeJson('manifest.json', {
    schemaVersion: 1,
    contentVersion: computeContentVersion(writer.dir),
    sources: {},
    counts: {},
  });
}
