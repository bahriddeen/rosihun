import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FreeTag, PremiumTag } from '@/components/Chip';
import { Cover } from '@/components/Cover';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import { StateView } from '@/components/StateView';
import { useContentDb } from '@/content/ContentProvider';
import { QueryView } from '@/content/QueryView';
import type { ReadingSummary } from '@/db/progress';
import { solvedByTopic } from '@/db/attempts';
import { useUserQuery } from '@/db/userQuery';
import { useLayout } from '@/lib/layout';

import { BookmarkRow } from '../notes/BookmarkRow';
import { NoteCard } from '../notes/NoteCard';
import { loadNotes, type NoteItem } from '../notes/notesList';
import { paywallHref } from '../premium/access';
import { LessonRow } from './LessonRow';
import type { Lesson, LibraryBook } from './library';
import { bookReading, lessonStatus } from './readingStatus';
import { useLibrary } from './useLibrary';
import { useReadingSummary } from './useReadingSummary';

type Tab = 'lessons' | 'notes' | 'bookmarks';

/** How many highlights (with or without a note) and bookmarks the book has. */
type NoteCounts = { notes: number; bookmarks: number };

function Tabs({
  value,
  onChange,
  counts,
}: {
  value: Tab;
  onChange: (tab: Tab) => void;
  counts: NoteCounts;
}) {
  const { t } = useTranslation();
  const tabs: { value: Tab; label: string }[] = [
    { value: 'lessons', label: t('book.lessons') },
    { value: 'notes', label: t('book.notes', { count: counts.notes }) },
    { value: 'bookmarks', label: t('book.bookmarks', { count: counts.bookmarks }) },
  ];
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('book.tabsLabel')}
      className="flex-row border-b border-line"
      style={{ gap: 24, marginTop: 20 }}
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <Tap
            key={tab.value}
            label={tab.label}
            role="tab"
            selected={selected}
            onPress={() => onChange(tab.value)}
            className={`justify-center ${selected ? 'border-primary' : 'border-transparent'}`}
            style={{ height: 40, borderBottomWidth: 2.5 }}
          >
            <AppText
              weight={selected ? 'semibold' : 'medium'}
              size={15}
              className={selected ? 'text-primary' : 'text-ink2'}
            >
              {tab.label}
            </AppText>
          </Tap>
        );
      })}
    </View>
  );
}

type BookHeaderProps = {
  entry: LibraryBook;
  summary: ReadingSummary;
  embedded: boolean;
  tab: Tab;
  onTab: (tab: Tab) => void;
  noteCounts: NoteCounts;
};

/** Everything above the lessons: cover, title, counts, buttons and the tabs. */
function BookHeader({ entry, summary, embedded, tab, onTab, noteCounts }: BookHeaderProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const where = bookReading(entry, summary);
  const percent = where ? Math.round(where.progress * 100) : 0;
  const quduri = entry.book.id === 'quduri';
  const readChapter = where ? where.lastChapterId : entry.book.chapters[0]?.id;

  const read = () => {
    if (readChapter)
      router.push({ pathname: '/reader/[chapterId]', params: { chapterId: readChapter } });
  };
  const counts = [
    t('book.lessonsCount', { count: entry.lessons.length }),
    ...(entry.questionCount > 0 ? [t('book.questionsCount', { count: entry.questionCount })] : []),
    t('book.notesCount', { count: noteCounts.notes }),
    ...(embedded ? [t('book.bookmarksCount', { count: noteCounts.bookmarks })] : []),
  ];
  const buttons = (
    <View className="flex-row" style={{ gap: 10, marginTop: embedded ? 16 : 14 }}>
      <View style={embedded ? undefined : { flex: 1 }}>
        <Button
          label={where ? t('home.continueReading') : t('home.startReading')}
          onPress={read}
          size="lg"
          icon="open-book"
          block={!embedded}
        />
      </View>
      {quduri ? (
        <Button
          label={embedded ? t('book.testWholeBook') : t('book.test')}
          onPress={() => router.dismissTo({ pathname: '/tests', params: { volume: '1' } })}
          variant="outline"
          size="lg"
          icon="tests"
        />
      ) : null}
    </View>
  );

  return (
    <View>
      <View className="flex-row" style={{ gap: embedded ? 28 : 16 }}>
        <Cover bookId={entry.book.id} width={embedded ? 150 : 104} />
        <View className="flex-1 justify-center">
          <View className="flex-row">{entry.tier === 'free' ? <FreeTag /> : <PremiumTag />}</View>
          <AppText
            accessibilityRole="header"
            weight="semibold"
            size={embedded ? 28 : 22}
            leading={1.15}
            className="text-ink"
            style={{ marginTop: 8 }}
          >
            {entry.book.titles[language]}
          </AppText>
          <AppText size={embedded ? 16 : 14} className="mt-1 text-ink2">
            {entry.book.authors[language]}
          </AppText>
          <View
            className="flex-row flex-wrap"
            style={{ columnGap: embedded ? 18 : 12, marginTop: 10 }}
          >
            {counts.map((count) => (
              <AppText key={count} size={embedded ? 14 : 13} className="text-ink2">
                {count}
              </AppText>
            ))}
          </View>
          {embedded && where ? (
            <View
              className="flex-row items-center"
              style={{ gap: 12, marginTop: 14, maxWidth: 420 }}
            >
              <View className="flex-1">
                <ProgressBar
                  value={where.progress}
                  label={t('home.percentRead', { percent })}
                  height={8}
                />
              </View>
              <AppText weight="semibold" size={13} className="text-ink">
                {t('home.percentRead', { percent })}
              </AppText>
            </View>
          ) : null}
          {embedded ? buttons : null}
        </View>
      </View>
      {!embedded && where ? (
        <View className="flex-row items-center" style={{ gap: 10, marginTop: 18 }}>
          <View className="flex-1">
            <ProgressBar
              value={where.progress}
              label={t('home.percentRead', { percent })}
              height={6}
            />
          </View>
          <AppText weight="semibold" size={13} className="text-ink2">
            {t('home.percentRead', { percent })}
          </AppText>
        </View>
      ) : null}
      {embedded ? null : buttons}
      <Tabs value={tab} onChange={onTab} counts={noteCounts} />
      {tab === 'lessons' && quduri ? (
        <AppText size={12} className="text-ink2" style={{ marginTop: 10 }}>
          {t('book.lessonHint')}
        </AppText>
      ) : null}
      {tab === 'lessons' ? (
        <View style={{ height: 4 }} />
      ) : (
        // Filters, colours and search are on the notes screen.
        <Tap
          role="link"
          label={t('notes.allNotes')}
          onPress={() => router.push({ pathname: '/notes', params: { book: entry.book.id } })}
          className="flex-row items-center self-end"
          style={{ minHeight: 40, gap: 4, marginTop: 6, marginBottom: 6 }}
        >
          <AppText weight="semibold" size={14} className="text-primary">
            {t('notes.allNotes')}
          </AppText>
          <Icon name="chevron-end" size={16} tone="primary" />
        </Tap>
      )}
    </View>
  );
}

/**
 * The book's page as one scrolling list: the header, then its lessons. A list draws only the lessons that
 * fit on screen and the rest while scrolling; drawing all of them (56 to 101) first made the page slow to open.
 */
function BookPage({
  library,
  entry,
  summary,
  embedded,
}: {
  library: LibraryBook[];
  entry: LibraryBook;
  summary: ReadingSummary;
  embedded: boolean;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('lessons');
  const contentDb = useContentDb();
  const bookId = entry.book.id;
  // The same key as the book's notes screen: both re-read after a highlight or bookmark changes.
  const notesState = useUserQuery(`notes:${bookId}`, (db) =>
    loadNotes(db, contentDb, library, bookId),
  );
  const notes = notesState.status === 'ready' ? notesState.data : NO_NOTES;
  const solvedState = useUserQuery('tests:solved-by-topic', solvedByTopic);
  const solved = solvedState.status === 'ready' ? solvedState.data : NO_SOLVED;
  const [now] = useState(Date.now);
  const { highlights, bookmarks } = useMemo(() => {
    const newest = [...notes].sort((a, b) => b.createdAt - a.createdAt);
    return {
      highlights: newest.filter((item) => item.kind === 'highlight'),
      bookmarks: newest.filter((item) => item.kind === 'bookmark'),
    };
  }, [notes]);
  const noteCounts = { notes: highlights.length, bookmarks: bookmarks.length };
  const quduri = entry.book.id === 'quduri';
  const lastChapterId = summary.lastByBook[entry.book.id];
  const renderRow = useCallback(
    ({ item }: { item: Lesson | NoteItem }) => {
      if (!('kind' in item))
        return (
          <LessonRow
            lesson={item}
            withTests={quduri}
            status={lessonStatus(item, summary.progress, lastChapterId)}
            solved={item.topicId ? (solved.get(item.topicId) ?? 0) : 0}
          />
        );
      return item.kind === 'highlight' ? (
        <NoteCard item={item} now={now} />
      ) : (
        <BookmarkRow item={item} now={now} />
      );
    },
    [quduri, summary.progress, lastChapterId, now, solved],
  );
  const data: readonly (Lesson | NoteItem)[] =
    tab === 'lessons' ? entry.lessons : tab === 'notes' ? highlights : bookmarks;
  return (
    <FlatList
      testID="book-lessons"
      data={data}
      keyExtractor={(item) => ('kind' in item ? item.id : item.kitabId)}
      renderItem={renderRow}
      ItemSeparatorComponent={tab === 'lessons' ? undefined : NoteGap}
      // A new reading summary (after reading) redraws the lessons' states.
      extraData={renderRow}
      ListHeaderComponent={
        <BookHeader
          entry={entry}
          summary={summary}
          embedded={embedded}
          tab={tab}
          onTab={setTab}
          noteCounts={noteCounts}
        />
      }
      ListEmptyComponent={
        tab === 'lessons' ? undefined : (
          <QueryView
            compact
            state={notesState}
            render={() => (
              <StateView
                kind="empty"
                compact
                icon={tab === 'notes' ? 'note' : 'bookmark'}
                title={tab === 'notes' ? t('book.notesEmpty') : t('book.bookmarksEmpty')}
                body={t('notes.emptyBody')}
              />
            )}
          />
        )
      }
      contentContainerStyle={
        embedded
          ? { paddingVertical: 28, paddingHorizontal: 40 }
          : { paddingTop: 4, paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }
      }
    />
  );
}

function Body({
  library,
  summary,
  bookId,
  embedded,
}: {
  library: LibraryBook[];
  summary: ReadingSummary;
  bookId: string;
  embedded: boolean;
}) {
  const { t } = useTranslation();
  const entry = library.find((b) => b.book.id === bookId);
  if (!entry) {
    return (
      <StateView
        kind="error"
        title={t('book.notFound')}
        body={t('book.notFoundBody')}
        action={{ label: t('book.toLibrary'), onPress: () => router.dismissTo('/library') }}
      />
    );
  }
  if (entry.locked) {
    return (
      <StateView
        kind="locked"
        action={{
          label: t('book.seePremium'),
          onPress: () => router.push(paywallHref({ kind: 'book', id: entry.book.id })),
        }}
      />
    );
  }
  return <BookPage library={library} entry={entry} summary={summary} embedded={embedded} />;
}

const NO_NOTES: NoteItem[] = [];
const NO_SOLVED: ReadonlyMap<string, number> = new Map();

function NoteGap() {
  return <View style={{ height: 10 }} />;
}

export type BookDetailProps = {
  bookId: string;
  /** Inside the tablet Library split view: no back button, larger cover and type. */
  embedded?: boolean;
};

/** A book's page (BookDetail.dc.html; the right pane of Tab-Library.dc.html). */
export function BookDetail({ bookId, embedded = false }: BookDetailProps) {
  const { t } = useTranslation();
  const state = useLibrary();
  const reading = useReadingSummary();
  const body = (
    <QueryView
      state={state}
      render={(library) => (
        <QueryView
          state={reading}
          render={(summary) => (
            <Body library={library} summary={summary} bookId={bookId} embedded={embedded} />
          )}
        />
      )}
    />
  );
  if (embedded) {
    return (
      <View testID="book-detail" className="flex-1">
        {body}
      </View>
    );
  }
  return (
    <SafeAreaView testID="book-detail" edges={['top']} className="flex-1 bg-bg">
      <View style={{ paddingHorizontal: 8, paddingTop: 4 }}>
        <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
      </View>
      {body}
    </SafeAreaView>
  );
}

/**
 * The `/book/<id>` route. On wide tablets (landscape) books open in the Library split view instead:
 * `dismissTo` returns to the tabs (a <Redirect> would stack a second copy of them).
 */
export function BookScreen() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { wide } = useLayout();
  // Expo Router's focus effect waits until the router is ready (a deep link opens this screen first).
  useFocusEffect(
    useCallback(() => {
      if (wide) router.dismissTo({ pathname: '/library', params: { book: bookId } });
    }, [wide, bookId]),
  );
  if (wide) return null;
  return <BookDetail bookId={bookId} />;
}
