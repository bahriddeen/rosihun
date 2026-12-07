import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { usePractice } from '@/stores/practice';

/**
 * The time now, updated every second while the exam is on screen. Each update also lets the store end
 * an exam whose time has run out, including when the app comes back from the background (timers do
 * not run there, so the end is checked from the start time, never counted down).
 */
export function useExamClock(): number {
  const tick = usePractice((s) => s.tick);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => {
      const time = Date.now();
      setNow(time);
      tick(time);
    };
    update();
    const timer = setInterval(update, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [tick]);
  return now;
}
