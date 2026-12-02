import { useShallow } from 'zustand/react/shallow';

import type { BookId } from '@/content/schema/book';
import { readingFor, useSettings } from '@/stores/settings';

/** The reading settings of one book: its own choices over the defaults from Settings. */
export function useReading(bookId: BookId) {
  return useSettings(useShallow((state) => readingFor(state, bookId)));
}
