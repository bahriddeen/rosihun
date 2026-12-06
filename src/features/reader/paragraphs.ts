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
