import { type ContentDb, getAccess, getResourcesTab, listFiqhItems } from '@/content/queries';
import type { Access } from '@/content/schema/access';
import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';
import { FIQH_ORDER } from '@/features/tests/FiqhChapterList';

/** The flashcard decks Resources lists (content/resources-tab.json), in the design's chapter order. */
export async function loadDecks(
  db: ContentDb,
): Promise<{ access: Access; decks: { chapter: FiqhChapter; cards: FiqhFlashcard[] }[] }> {
  const [tab, access] = await Promise.all([getResourcesTab(db), getAccess(db)]);
  const chapters = FIQH_ORDER.filter((chapter) =>
    tab.flashcardDecks.some((deck) => deck.chapter === chapter),
  );
  const decks = await Promise.all(
    chapters.map(async (chapter) => ({
      chapter,
      cards: await listFiqhItems(db, chapter, 'flashcard'),
    })),
  );
  return { access, decks };
}
