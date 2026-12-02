import { router } from 'expo-router';

import type { Layout } from '@/lib/layout';

import { paywallHref } from '../premium/access';
import type { LibraryBook } from '../library/library';

/**
 * Opens a book from a cover: the paywall if locked, the Library split view on wide tablets (landscape),
 * else the book page (phones and tablets in portrait, where two panes do not fit).
 */
export function openBook(entry: LibraryBook, layout: Pick<Layout, 'wide'>): void {
  const id = entry.book.id;
  if (entry.locked) router.push(paywallHref({ kind: 'book', id }));
  else if (layout.wide) router.push({ pathname: '/library', params: { book: id } });
  else router.push({ pathname: '/book/[bookId]', params: { bookId: id } });
}
