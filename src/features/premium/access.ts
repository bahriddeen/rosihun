import type { Access } from '@/content/schema/access';
import { BookIdSchema, type BookId } from '@/content/schema/book';
import { FiqhChapterSchema, type FiqhChapter } from '@/content/schema/fiqh';

/** Something that can be free or Premium (content/access.json): a book, a test volume, a fiqh chapter. */
export type AccessItem =
  | { kind: 'book'; id: BookId }
  | { kind: 'volume'; volume: 1 | 2 | 3 | 4 }
  | { kind: 'fiqh'; chapter: FiqhChapter };

const VOLUMES = [1, 2, 3, 4] as const;

export const ALL_ACCESS_ITEMS: readonly AccessItem[] = [
  ...BookIdSchema.options.map((id): AccessItem => ({ kind: 'book', id })),
  ...VOLUMES.map((volume): AccessItem => ({ kind: 'volume', volume })),
  ...FiqhChapterSchema.options.map((chapter): AccessItem => ({ kind: 'fiqh', chapter })),
];

function tierOf(access: Access, item: AccessItem) {
  switch (item.kind) {
    case 'book':
      return access.books[item.id];
    case 'volume':
      return access.testVolumes[String(item.volume) as '1' | '2' | '3' | '4'];
    case 'fiqh':
      return access.fiqh[item.chapter];
  }
}

/** Free items are open to everyone; Premium items only once Premium is unlocked. */
export function canAccess(access: Access, item: AccessItem, premium: boolean): boolean {
  return premium || tierOf(access, item) === 'free';
}

function itemParam(item: AccessItem): string {
  switch (item.kind) {
    case 'book':
      return `book:${item.id}`;
    case 'volume':
      return `volume:${item.volume}`;
    case 'fiqh':
      return `fiqh:${item.chapter}`;
  }
}

/** The paywall for a locked item: `/paywall?item=book:jawhara`. */
export function paywallHref(item: AccessItem): `/paywall?item=${string}` {
  return `/paywall?item=${itemParam(item)}`;
}

/** The `item` parameter of the paywall back to an item; anything unknown is null. */
export function parseAccessItem(param: unknown): AccessItem | null {
  if (typeof param !== 'string') return null;
  const [kind, value, ...rest] = param.split(':');
  if (rest.length > 0 || value === undefined) return null;
  if (kind === 'book') {
    const id = BookIdSchema.safeParse(value);
    return id.success ? { kind, id: id.data } : null;
  }
  if (kind === 'volume') {
    const volume = VOLUMES.find((v) => String(v) === value);
    return volume === undefined ? null : { kind, volume };
  }
  if (kind === 'fiqh') {
    const chapter = FiqhChapterSchema.safeParse(value);
    return chapter.success ? { kind, chapter: chapter.data } : null;
  }
  return null;
}
