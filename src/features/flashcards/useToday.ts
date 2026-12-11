import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localDay } from '@/db/localDay';

/** Milliseconds from `now` to just after the next local midnight. */
function untilMidnight(now: number): number {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 1).getTime() - now;
}

/**
 * The phone's local date (`YYYY-MM-DD`), kept current: read again when the app comes back to the
 * front (timers sleep in the background) and at midnight while it stays open.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDay(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      timer = setTimeout(() => {
        const day = localDay(Date.now());
        // Early (the clock was set back): still the same day, so wait for the new midnight.
        if (day === today) arm();
        else setToday(day);
      }, untilMidnight(Date.now()));
    };
    arm();
    return () => clearTimeout(timer);
  }, [today]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(localDay(Date.now()));
    });
    return () => subscription.remove();
  }, []);
  return today;
}
