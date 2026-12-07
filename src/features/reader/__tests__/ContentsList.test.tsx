import { fireEvent, screen } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import { savePosition } from '@/db/progress';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import { type LibraryBook, loadLibrary } from '../../library/library';
import { ContentsList, type Heading } from '../ContentsList';

const db = fixtureContentDb();
afterAll(() => db.close());
let entry: LibraryBook;
beforeAll(async () => {
  // The fixture book has one chapter: add a second lesson with one chapter.
  const quduri = (await loadLibrary(db, false)).find((b) => b.book.id === 'quduri')!;
  const [chapter] = quduri.book.chapters;
  const [lesson] = quduri.lessons;
  entry = {
    ...quduri,
    book: {
      ...quduri.book,
      chapters: [
        chapter!,
        { ...chapter!, id: 'quduri-k02-1', kitabId: 'quduri-k02', key: 'k02-1', kitabIndex: 2 },
      ],
    },
    lessons: [
      lesson!,
      {
        ...lesson!,
        kitabId: 'quduri-k02',
        number: 2,
        title: null,
        arabicTitle: 'كِتَابُ الصَّلَاةِ',
        firstChapterId: 'quduri-k02-1',
        chapterIds: ['quduri-k02-1'],
      },
    ],
  };
});
let userDb: TestUserDb;
beforeEach(async () => {
  userDb = await memoryUserDb();
});
afterEach(() => userDb.close());

const HEADINGS: Heading[] = [
  { id: 'quduri-k01-p0002', level: 2, text: 'فَرْضُ الْوُضُوءِ' },
  { id: 'quduri-k01-p0003', level: 3, text: 'مِقْدَارُ الْمَسْحِ' },
  { id: 'quduri-k01-p0004', level: 2, text: 'سُنَنُ الْوُضُوءِ' },
];

function renderList(props: Partial<Parameters<typeof ContentsList>[0]> = {}) {
  const onSelect = jest.fn();
  const onHeading = jest.fn();
  const done = renderWithProviders(
    <ContentsList
      entry={entry}
      currentId="quduri-k01-1"
      headings={HEADINGS}
      onSelect={onSelect}
      onHeading={onHeading}
      {...props}
    />,
    { db, userDb },
  );
  return { onSelect, onHeading, done };
}

describe('ContentsList', () => {
  test("the open chapter's section headings follow it, in order", async () => {
    const { done } = renderList();
    await done;
    const rows = screen
      .getAllByTestId(/^contents-(chapter|heading)-/)
      .map((row) => row.props.testID);
    const open = rows.indexOf('contents-chapter-quduri-k01-1');
    expect(rows.slice(open + 1, open + 4)).toEqual([
      'contents-heading-quduri-k01-p0002',
      'contents-heading-quduri-k01-p0003',
      'contents-heading-quduri-k01-p0004',
    ]);
    // Only the open chapter shows its headings.
    expect(rows.filter((id) => id.startsWith('contents-heading-'))).toHaveLength(3);
    expectEveryPressableLabelled(screen);
  });

  test('a heading scrolls the page to it; another chapter opens that chapter', async () => {
    const { done, onHeading, onSelect } = renderList();
    await done;
    await fireEvent.press(screen.getByRole('button', { name: 'مِقْدَارُ الْمَسْحِ' }));
    expect(onHeading).toHaveBeenCalledWith('quduri-k01-p0003');
    const other = entry.book.chapters[1]!;
    await fireEvent.press(screen.getByTestId(`contents-chapter-${other.id}`));
    expect(onSelect).toHaveBeenCalledWith(other.id);
  });

  test('a chapter read to the end is marked read; the open one is marked current', async () => {
    const other = entry.book.chapters[1]!;
    await savePosition(userDb, {
      bookId: 'quduri',
      chapterId: other.id,
      paragraphId: null,
      offset: 0,
      progress: 1,
    });
    const { done } = renderList();
    await done;
    expect(await screen.findByTestId(`contents-dot-done-${other.id}`)).toBeTruthy();
    expect(screen.getByTestId('contents-dot-current-quduri-k01-1')).toBeTruthy();
    expect(
      screen.getByTestId('contents-chapter-quduri-k01-1').props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(screen.getByTestId(`contents-chapter-${other.id}`).props.accessibilityLabel).toMatch(
      /Öqildi$/,
    );
  });

  test('it opens scrolled to the open chapter', async () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex');
    try {
      const { done } = renderList({ currentId: 'quduri-k02-1' });
      await done;
      await fireEvent(screen.getByTestId('contents-list'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 700 } },
      });
      // Lesson 1 (row 0) has no headings now: lesson 2's chapter is row 1.
      expect(scrollToIndex).toHaveBeenCalledWith(expect.objectContaining({ index: 1 }));
    } finally {
      scrollToIndex.mockRestore();
    }
  });
  test('a jump still waiting for the next frame is cancelled when the list closes', async () => {
    const frames = new Set<number>();
    let next = 1;
    const request = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation(() => frames.add(next) && next++);
    const cancel = jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) => {
      if (typeof id === 'number') frames.delete(id);
    });
    try {
      const { done } = renderList({ currentId: 'quduri-k02-1' });
      await done;
      await fireEvent(screen.getByTestId('contents-list'), 'scrollToIndexFailed', {
        index: 1,
        averageItemLength: 48,
        highestMeasuredFrameIndex: 0,
      });
      expect(frames.size).toBe(1);
      await screen.unmount();
      expect(frames.size).toBe(0);
    } finally {
      request.mockRestore();
      cancel.mockRestore();
    }
  });
});
