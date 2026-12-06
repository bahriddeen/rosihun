import { useEffect, useMemo } from 'react';

import { useContentDb } from '@/content/ContentDbContext';
import { chaptersOfParagraphs } from '@/content/queries';
import { type Highlight, highlightsForChapter, updateHighlight } from '@/db/highlights';
import { notifyUserDataChanged, useUserDb, useUserQuery } from '@/db/userQuery';
import { reportError } from '@/lib/reportError';
import { useSameValue } from '@/lib/useSameValue';

import type { PageHighlight, PageParagraph } from './bridge';
import { type ChapterHighlights, resolveChapterHighlights } from './resolveHighlights';
import { anchorText } from './textModel';

const NONE: readonly PageHighlight[] = [];

/**
 * The chapter's highlights, found in its current text: `rows` as saved (null while read), `draw` as
 * the page draws them. What a content update moved, or lost, is saved once, then read again.
 */
export function useChapterHighlights(
  chapterId: string,
  paragraphs: readonly PageParagraph[] | null,
): { rows: Highlight[] | null; draw: readonly PageHighlight[] } {
  const contentDb = useContentDb();
  const userDb = useUserDb();
  const texts = useMemo(
    () => paragraphs?.map((p) => ({ id: p.id, text: anchorText(p.html) })) ?? null,
    [paragraphs],
  );
  const state = useUserQuery(
    `highlights:${chapterId}:${texts ? 'text' : 'waiting'}`,
    async (db): Promise<(ChapterHighlights & { rows: Highlight[] }) | null> => {
      if (!texts) return null;
      const rows = await highlightsForChapter(
        db,
        chapterId,
        texts.map((p) => p.id),
      );
      const here = new Set(texts.map((p) => p.id));
      // Only highlights whose first paragraph left this chapter need to know where it went.
      const away = rows.map((h) => h.anchor.startParagraphId).filter((id) => !here.has(id));
      const elsewhere = await chaptersOfParagraphs(contentDb, away);
      return { rows, ...resolveChapterHighlights(chapterId, rows, texts, elsewhere) };
    },
  );
  const result = state.status === 'ready' ? state.data : null;

  useEffect(() => {
    if (!result || result.changes.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const { id, change } of result.changes) await updateHighlight(userDb, id, change);
    })().then(
      () => {
        if (!cancelled) notifyUserDataChanged();
      },
      (error: unknown) => reportError(error, 'reader.saveHighlights'),
    );
    return () => {
      cancelled = true;
    };
  }, [result, userDb]);

  // The same array while the highlights are the same: the page redraws them only when they change.
  const draw = useSameValue(result?.draw ?? NONE);
  return { rows: result?.rows ?? null, draw };
}
