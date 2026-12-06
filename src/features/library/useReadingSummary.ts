import type { QueryState } from '@/content/useContentQuery';
import { EMPTY_SUMMARY, readingSummary, type ReadingSummary } from '@/db/progress';
import { useUserQuery } from '@/db/userQuery';

/**
 * What the library screens show about reading (last chapter, percentages), read again after every
 * save. A failed read (already reported) shows the books as not started: the screens still work.
 */
export function useReadingSummary(): QueryState<ReadingSummary> {
  const state = useUserQuery('reading-summary', readingSummary);
  return state.status === 'error' ? { status: 'ready', data: EMPTY_SUMMARY } : state;
}
