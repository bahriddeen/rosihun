import type { QueryState } from '@/content/useContentQuery';
import { type UserStats, userStats } from '@/db/stats';
import { useUserQuery } from '@/db/userQuery';

/** Streak, solved, % correct, lessons read and this week, read again after every change. */
export function useUserStats(): QueryState<UserStats> {
  return useUserQuery('stats:user', (db) => userStats(db));
}

/** "75%", or a dash before the first answer. */
export function percentText(percent: number | null): string {
  return percent === null ? '—' : `${percent}%`;
}
