import { join, resolve } from 'node:path';

/**
 * Where everything is. `resources/` is the client's material and is only ever read.
 * Folder names keep their Turkish characters and spaces. The Uzbek question books are named
 * "… ARAPÇA …" but sit in `TEST SORULARI ÖZBEKÇE/` and contain Uzbek: the folder decides the language.
 */
export const ROOT = resolve(__dirname, '..', '..');
export const RESOURCES = join(ROOT, 'resources');
export const CONTENT_DIR = join(ROOT, 'content');
export const CONFIG_DIR = join(__dirname, 'config');

const tests = join(RESOURCES, '2. Tests');

export const SOURCES = {
  about: {
    uz: join(RESOURCES, '1 Who we are', 'Biz_Kimiz_Ozbekcha.docx'),
    tr: join(RESOURCES, '1 Who we are', 'Biz Kimiz Türkça.docx'),
    ar: join(RESOURCES, '1 Who we are', 'Biz_Kimiz_Arapca.docx'),
  },
  books: {
    quduri: join(RESOURCES, '3 ARAPÇA ORJİNAL METİN', 'KUDURİ HAREKELİ TAM METNİ.docx'),
    jawhara: join(RESOURCES, '4 KİTABIN ŞERHİ', 'الجوهرة النيرة.docx'),
    lubab: join(RESOURCES, '4 KİTABIN ŞERHİ', 'اللباب في شرح الكتاب.docx'),
  },
  /** Quduri question books, volumes 1–4. */
  questionBooks: {
    uz: [1, 2, 3, 4].map((v) =>
      join(tests, 'TEST SORULARI ÖZBEKÇE', `${v} ARAPÇA TEST METİN ŞERH KAYNAKLI.docx`),
    ),
    tr: [1, 2, 3, 4].map((v) =>
      join(tests, 'TEST SORULARI TÜRKÇE', `${v} TÜRKÇE TEST METİN ŞERH KAYNAKLI.docx`),
    ),
    ar: [1, 2, 3, 4].map((v) =>
      join(tests, 'TEST SORULARI ARAPÇA', `${v} ARAPÇA TES METİN ŞERH KAYNAKLI.docx`),
    ),
  },
  fiqhSheets: {
    zakat: {
      uz: join(tests, 'TEST SORULARI ÖZBEKÇE', '1 Zakot_Savollar_Bazasi_UZ.xlsx'),
      tr: join(tests, 'TEST SORULARI TÜRKÇE', '1 Zekat_Soru_Bankasi_TR.xlsx'),
      ar: join(tests, 'TEST SORULARI ARAPÇA', '1 Zekat_Soru_Bankasi_AR.xlsx'),
    },
    najasat: {
      uz: join(tests, 'TEST SORULARI ÖZBEKÇE', '1 Najosat_Savollar_Bazasi_UZ.xlsx'),
      tr: join(tests, 'TEST SORULARI TÜRKÇE', '1 Necaset_Soru_Bankasi_TR.xlsx'),
      ar: join(tests, 'TEST SORULARI ARAPÇA', '1 Necaset_Soru_Bankasi_AR.xlsx'),
    },
  },
  quizApps: {
    zakat: join(RESOURCES, 'QUİZ uçun namuna', 'Zekat_Quiz_Uygulamasi.html'),
    najasat: join(RESOURCES, 'QUİZ uçun namuna', 'Necaset_Quiz_Uygulamasi.html'),
    fasting: join(RESOURCES, 'QUİZ uçun namuna', 'Oruc_Quiz_Uygulamasi.html'),
  },
  access: join(CONFIG_DIR, 'access.json'),
} as const;
