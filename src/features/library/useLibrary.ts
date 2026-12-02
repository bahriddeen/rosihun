import { useContentQuery } from '@/content/useContentQuery';

import { usePremium } from '../premium/usePremium';
import { loadLibrary } from './library';

/** The three books with their lessons and lock state; shared (cached) by Home, Library and the book page. */
export function useLibrary() {
  const premium = usePremium();
  return useContentQuery(`library:${premium ? 'premium' : 'free'}`, (db) =>
    loadLibrary(db, premium),
  );
}
