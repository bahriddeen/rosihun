import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { Bookmark } from '@/db/bookmarks';
import type { Highlight } from '@/db/highlights';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';
import { READER_THEMES } from '@/theme/reader';

import { type LibraryBook, loadLibrary } from '../../library/library';
import { type PanelTab, ReaderPanel } from '../ReaderPanel';

const db = fixtureContentDb();
afterAll(() => db.close());
let entry: LibraryBook;
beforeAll(async () => {
  entry = (await loadLibrary(db, false)).find((b) => b.book.id === 'quduri')!;
});

const NOW = Date.now();
function highlight(id: string, quote: string, note: string | null, createdAt: number): Highlight {
  return {
    id,
    bookId: 'quduri',
    chapterId: 'quduri-k01-1',
    anchor: {
      startParagraphId: 'quduri-k01-p0002',
      startOffset: 0,
      endParagraphId: 'quduri-k01-p0002',
      endOffset: quote.length,
      quote,
      prefix: '',
      suffix: '',
    },
    color: 0,
    note,
    orphaned: false,
    createdAt,
    updatedAt: createdAt,
  };
}
const OLDER = highlight('h1', 'الْكَلِمَةُ', null, NOW - 60_000);
const NEWER = highlight('h2', 'مِقْدَارُ', 'Mash — boşning törtdan biri', NOW);
const BOOKMARK: Bookmark = {
  id: 'b1',
  bookId: 'quduri',
  chapterId: 'quduri-k01-1',
  paragraphId: 'quduri-k01-p0003',
  excerpt: 'وَسُنَنُ الطَّهَارَةِ',
  createdAt: NOW,
};

function renderPanel(
  tab: PanelTab,
  props: Partial<Parameters<typeof ReaderPanel>[0]> = {},
): Promise<unknown> {
  return renderWithProviders(
    <ReaderPanel
      variant="side"
      entry={entry}
      chapterId="quduri-k01-1"
      tab={tab}
      onTabChange={jest.fn()}
      onSelectChapter={jest.fn()}
      headings={[]}
      onSelectHeading={jest.fn()}
      highlights={[OLDER, NEWER]}
      bookmarks={[BOOKMARK]}
      onOpenHighlight={jest.fn()}
      onOpenBookmark={jest.fn()}
      onAllNotes={jest.fn()}
      colors={READER_THEMES.light}
      {...props}
    />,
  );
}

describe('ReaderPanel', () => {
  test("Notes: this chapter's highlights, newest first, with the note or 'highlight only'", async () => {
    const onOpenHighlight = jest.fn();
    await renderPanel('notes', { onOpenHighlight });
    const cards = screen.getAllByTestId(/^panel-note-/);
    expect(cards.map((card) => card.props.testID)).toEqual(['panel-note-h2', 'panel-note-h1']);
    expect(screen.getByText('Mash — boşning törtdan biri')).toBeTruthy();
    expect(screen.getByText(/faqat belgi/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('panel-note-h2'));
    expect(onOpenHighlight).toHaveBeenCalledWith(NEWER);
    expectEveryPressableLabelled(screen);
  });

  test('Notes: the editor sits at the top, and "All notes" opens the notes of the book', async () => {
    const onAllNotes = jest.fn();
    await renderPanel('notes', { editor: <Text>EDITOR</Text>, onAllNotes });
    expect(screen.getByText('EDITOR')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'Barça izohlar' }));
    expect(onAllNotes).toHaveBeenCalled();
  });

  test('Notes and Bookmarks say when there are none', async () => {
    await renderPanel('notes', { highlights: [] });
    expect(screen.getByText('Bu bölimda hali izoh yöq')).toBeTruthy();
    await renderPanel('bookmarks', { bookmarks: [] });
    expect(screen.getByText('Bu bölimda hali xatçöp yöq')).toBeTruthy();
  });

  test("Bookmarks: this chapter's bookmarks open their paragraph", async () => {
    const onOpenBookmark = jest.fn();
    await renderPanel('bookmarks', { onOpenBookmark });
    await fireEvent.press(screen.getByRole('button', { name: /وَسُنَنُ الطَّهَارَةِ/ }));
    expect(onOpenBookmark).toHaveBeenCalledWith('quduri-k01-p0003');
  });

  test('tabs switch between notes, bookmarks and contents', async () => {
    const onTabChange = jest.fn();
    await renderPanel('notes', { onTabChange });
    await fireEvent.press(screen.getByRole('tab', { name: 'Xatçöplar' }));
    expect(onTabChange).toHaveBeenCalledWith('bookmarks');
  });
});
