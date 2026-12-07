import { router } from 'expo-router';
import { useRef } from 'react';

import { useUiLanguage } from '@/components/AppText';
import { useContentDb } from '@/content/ContentDbContext';
import { useUserQuery } from '@/db/userQuery';
import { loadMistakes, startMistakes } from '@/features/practice/startMistakes';
import { usePremium } from '@/features/premium/usePremium';
import { reportError } from '@/lib/reportError';

/** Home's "work on mistakes": how many there are, and starting their review. */
export function useMistakes() {
  const contentDb = useContentDb();
  const language = useUiLanguage();
  const premium = usePremium();
  const state = useUserQuery(`home:mistakes:${premium ? 'premium' : 'free'}`, (db) =>
    loadMistakes(db, contentDb, premium),
  );
  const starting = useRef(false);
  const mistakes = state.status === 'ready' ? state.data : null;
  return {
    attempted: mistakes?.attempted ?? false,
    count: mistakes?.questions.length ?? 0,
    start: async () => {
      if (!mistakes || mistakes.questions.length === 0 || starting.current) return;
      starting.current = true;
      try {
        if ((await startMistakes(contentDb, mistakes.questions, language)) > 0)
          router.push('/practice');
      } catch (error) {
        reportError(error, 'tests.mistakes');
      } finally {
        starting.current = false;
      }
    },
  };
}
