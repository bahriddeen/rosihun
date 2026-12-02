import type { ChapterContent } from '@/content/queries';
import { htmlToPlainText } from '@/content/text/html';

export type DisplayBlock = { id: string; kind: 'h1' | 'h2' | 'h3' | 'p' | 'notes'; text: string };

const BACK_LINK = /<a[^>]*class="footnote-backref"[^>]*>[\s\S]*?<\/a>/g;

/**
 * The chapter as plain-text blocks for the Phase 2 native reader: footnote marks and formatting removed,
 * empty blocks dropped, the footnotes as one numbered block at the end. (Phase 3's web view reader keeps
 * bold, the Quran font, highlights and selection.)
 */
export function toDisplayBlocks(
  chapter: Pick<ChapterContent, 'id' | 'paragraphs' | 'notesHtml'>,
): DisplayBlock[] {
  const blocks: DisplayBlock[] = chapter.paragraphs
    .map((p) => ({ id: p.id, kind: p.kind, text: htmlToPlainText(p.html) }))
    .filter((block) => block.text.length > 0);
  if (chapter.notesHtml) {
    const items = [...chapter.notesHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)]
      .map((match) => htmlToPlainText((match[1] ?? '').replace(BACK_LINK, '')))
      .filter((text) => text.length > 0);
    if (items.length > 0) {
      blocks.push({
        id: `${chapter.id}-notes`,
        kind: 'notes',
        text: items.map((text, i) => `${i + 1}. ${text}`).join('\n'),
      });
    }
  }
  return blocks;
}

/** The chapters before and after one chapter of a book (null at the ends). */
export function chapterNeighbours(
  chapters: readonly { id: string }[],
  chapterId: string,
): { previous: string | null; next: string | null } {
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  return {
    previous: index > 0 ? (chapters[index - 1]?.id ?? null) : null,
    next: index >= 0 ? (chapters[index + 1]?.id ?? null) : null,
  };
}

export type ScrollMetrics = { offset: number; content: number; viewport: number };

/** "Page X / Y" = screens of the current chapter (PLAN.md §8 Q8), and the scroll progress 0–1. */
export function pageInfo({ offset, content, viewport }: ScrollMetrics): {
  page: number;
  pages: number;
  progress: number;
} {
  const maxScroll = content - viewport;
  if (viewport <= 0 || maxScroll <= 0)
    return { page: 1, pages: 1, progress: content > 0 && viewport > 0 ? 1 : 0 };
  const progress = Math.min(1, Math.max(0, offset / maxScroll));
  const pages = Math.ceil(content / viewport);
  const page =
    progress >= 1 ? pages : Math.min(pages, Math.floor(Math.max(0, offset) / viewport) + 1);
  return { page, pages, progress };
}
