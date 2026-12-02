import { router } from 'expo-router';

import type { Layout } from '@/lib/layout';

import { paywallHref } from '../premium/access';
import type { LibraryBook } from '../library/library';

/** Opens a book from a cover: the paywall if locked, the Library split view on tablets, else the book page. */
export function openBook(entry: LibraryBook, layout: Pick<Layout, 'kind'>): void {
  const id = entry.book.id;
  if (entry.locked) router.push(paywallHref({ kind: 'book', id }));
  else if (layout.kind === 'tablet') router.push({ pathname: '/library', params: { book: id } });
  else router.push({ pathname: '/book/[bookId]', params: { bookId: id } });
}
