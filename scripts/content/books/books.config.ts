import type { Localized } from '../../../src/content/schema/common';
import type { BookKey } from './structure';

/**
 * Book titles and authors in the three UI languages. Drafted by Claude (Uzbek in the new letters);
 * the client proofreads them in the review pages.
 */
export const BOOKS: readonly { id: BookKey; titles: Localized; authors: Localized }[] = [
  {
    id: 'quduri',
    titles: { uz: 'Muxtasar al-Quduriy', tr: "Muhtasarü'l-Kudûrî", ar: 'مختصر القدوري' },
    authors: {
      uz: 'Abul Husayn Ahmad ibn Muhammad al-Quduriy',
      tr: "Ebü'l-Hüseyin Ahmed b. Muhammed el-Kudûrî",
      ar: 'أبو الحسين أحمد بن محمد القدوري',
    },
  },
  {
    id: 'jawhara',
    titles: { uz: 'al-Javhara an-Nayyira', tr: 'el-Cevhere en-Neyyire', ar: 'الجوهرة النيرة' },
    authors: {
      uz: 'Abu Bakr ibn Ali al-Haddodiy',
      tr: 'Ebû Bekir b. Ali el-Haddâdî',
      ar: 'أبو بكر بن علي الحدادي',
    },
  },
  {
    id: 'lubab',
    titles: {
      uz: 'al-Lubob fi şarh al-Kitob',
      tr: "el-Lübâb fî Şerhi'l-Kitâb",
      ar: 'اللباب في شرح الكتاب',
    },
    authors: {
      uz: 'Abdulğaniy al-Ğunaymiy al-Maydoniy',
      tr: 'Abdülganî el-Guneymî el-Meydânî',
      ar: 'عبد الغني الغنيمي الميداني',
    },
  },
];

/** A kitab longer than this is split into reading parts at bab headings (docs/PLAN.md §7.4). */
export const MAX_PART_CHARS = 60_000;
