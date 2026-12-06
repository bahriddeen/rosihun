import type { Highlight, HighlightChange } from '@/db/highlights';

import { type AnchorParagraph, resolveAnchor } from './anchor';
import type { PageHighlight } from './bridge';

export type ChapterHighlights = {
  /** The highlights found in this chapter, as the page draws them. */
  draw: PageHighlight[];
  /** What to save: moved anchors, a new chapter, lost or found again. */
  changes: { id: string; change: HighlightChange }[];
};

/**
 * Finds the chapter's highlights in its current text (after a content update the text may differ).
 * A highlight not found here whose paragraph is now in another chapter (`elsewhere`: paragraph →
 * chapter) moves to that chapter and is found when it opens; otherwise it is marked lost, never deleted.
 */
export function resolveChapterHighlights(
  chapterId: string,
  highlights: readonly Highlight[],
  paragraphs: readonly AnchorParagraph[],
  elsewhere: ReadonlyMap<string, string>,
): ChapterHighlights {
  const draw: PageHighlight[] = [];
  const changes: { id: string; change: HighlightChange }[] = [];
  for (const highlight of highlights) {
    const result = resolveAnchor(highlight.anchor, paragraphs);
    const change: HighlightChange = {};
    if (result.status === 'orphaned') {
      const moved = elsewhere.get(highlight.anchor.startParagraphId);
      if (moved && moved !== chapterId) change.chapterId = moved;
      else if (!highlight.orphaned) change.orphaned = true;
    } else {
      draw.push({
        id: highlight.id,
        color: highlight.color,
        anchor: result.anchor,
        createdAt: highlight.createdAt,
        hasNote: highlight.note !== null && highlight.note.trim().length > 0,
      });
      if (result.status === 'moved') change.anchor = result.anchor;
      if (highlight.chapterId !== chapterId) change.chapterId = chapterId;
      if (highlight.orphaned) change.orphaned = false;
    }
    if (Object.keys(change).length > 0) changes.push({ id: highlight.id, change });
  }
  return { draw, changes };
}
