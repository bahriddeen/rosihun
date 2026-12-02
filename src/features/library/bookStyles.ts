import type { BookId } from '@/content/schema/book';
import type { Localized } from '@/content/schema/common';
import colors from '@/theme/colors.json';

export type BookStyle = {
  /** Cover colour (design cover palette). */
  color: string;
  /** Short Arabic title printed on the cover. */
  arabicShort: string;
  /** Short name under the Arabic title on Uzbek and Turkish covers. */
  latinShort: Localized;
};

/**
 * How each book looks on its generated cover (Cover.dc.html). The design shows sample books, so the
 * colours for the three real books are our choice from its palette (docs/PLAN.md §9.12).
 */
export const BOOK_STYLES: Record<BookId, BookStyle> = {
  quduri: {
    color: colors.books.quduri,
    arabicShort: 'القدوري',
    latinShort: { uz: 'Quduriy', tr: 'Kudûrî', ar: 'القدوري' },
  },
  jawhara: {
    color: colors.books.jawhara,
    arabicShort: 'الجوهرة النيرة',
    latinShort: { uz: 'Javhara', tr: 'Cevhere', ar: 'الجوهرة' },
  },
  lubab: {
    color: colors.books.lubab,
    arabicShort: 'اللباب',
    latinShort: { uz: 'Lubob', tr: 'Lübâb', ar: 'اللباب' },
  },
};
