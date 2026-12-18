import type { QueryState } from '@/content/useContentQuery';
import { type UserStats, userStats } from '@/db/stats';
import { useUserQuery } from '@/db/userQuery';
import { useToday } from '@/features/flashcards/useToday';

/**
 * Streak, solved, % correct, lessons read and this week, read again after every change and when the
 * day turns (the streak and the week depend on today's date).
 */
export function useUserStats(): QueryState<UserStats> {
  const today = useToday();
  return useUserQuery(`stats:user:${today}`, (db) => userStats(db));
}

/** "75%", or a dash before the first answer. */
export function percentText(percent: number | null): string {
  return percent === null ? '—' : `${percent}%`;
}
