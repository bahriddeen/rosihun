import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  type LayoutChangeEvent,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import { getChapter } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import { useContentQuery } from '@/content/useContentQuery';
import { useLayout } from '@/lib/layout';
import { useReadingRecent } from '@/stores/readingRecent';
import { READER_SIZES, READER_SPACING, READER_THEMES, readerThemeFor } from '@/theme/reader';
import { SchemeScope } from '@/theme/SchemeScope';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { lessonNumberLabel, type LibraryBook } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { paywallHref } from '../premium/access';
import { ContentsList } from './ContentsList';
import { DisplaySheet } from './DisplaySheet';
import { chapterNeighbours, type DisplayBlock, pageInfo, toDisplayBlocks } from './paragraphs';
import { ParagraphView, type ParagraphStyle } from './ParagraphView';
import { ReaderBottomBar } from './ReaderBottomBar';
import { ReaderHeader } from './ReaderHeader';
import { ReaderSidePanel, type SidePanelTab } from './ReaderSidePanel';
import { useReading } from './useReading';

/** A state (locked, not found) with a way back, for a route that has no header of its own. */
function Frame({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View style={{ paddingHorizontal: 8, paddingTop: 4 }}>
        <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
      </View>
      {children}
    </SafeAreaView>
  );
}

type PageState = { page: number; pages: number; progress: number };

function ChapterText({
  content,
  look,
  header,
  paragraph,
  onPage,
}: {
  content: Parameters<typeof toDisplayBlocks>[0];
  look: ParagraphStyle;
  header: React.ReactElement;
  paragraph: string | undefined;
  onPage: (state: PageState) => void;
}) {
  // Built once per chapter: the page line re-renders the reader as it scrolls, and a new array would
  // re-render every paragraph (ParagraphView is memoized on its block).
  const blocks = useMemo(() => toDisplayBlocks(content), [content]);
  const { wide, kind } = useLayout();
  const list = useRef<FlatList<DisplayBlock>>(null);
  const metrics = useRef({ offset: 0, content: 0, viewport: 0 });
  const scrolled = useRef(false);
  const target = paragraph ? blocks.findIndex((block) => block.id === paragraph) : -1;

  const report = useCallback(() => onPage(pageInfo(metrics.current)), [onPage]);
  const renderItem = useCallback<ListRenderItem<DisplayBlock>>(
    ({ item }) => <ParagraphView block={item} look={look} />,
    [look],
  );
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    metrics.current = {
      offset: contentOffset.y,
      content: contentSize.height,
      viewport: layoutMeasurement.height,
    };
    report();
  };
  const onLayout = (event: LayoutChangeEvent) => {
    metrics.current = { ...metrics.current, viewport: event.nativeEvent.layout.height };
    report();
    if (target > 0 && !scrolled.current) {
      scrolled.current = true;
      list.current?.scrollToIndex({ index: target, animated: false });
    }
  };
  const side = kind === 'tablet' ? (wide ? 56 : 40) : 24;
  return (
    <FlatList
      ref={list}
      testID="chapter-text"
      data={blocks}
      keyExtractor={(block) => block.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      onScroll={onScroll}
      scrollEventThrottle={32}
      onLayout={onLayout}
      onContentSizeChange={(_, height) => {
        metrics.current = { ...metrics.current, content: height };
        report();
      }}
      onScrollToIndexFailed={(info) => {
        list.current?.scrollToOffset({
          offset: info.averageItemLength * info.index,
          animated: false,
        });
        setTimeout(() => list.current?.scrollToIndex({ index: info.index, animated: false }), 100);
      }}
      initialNumToRender={8}
      windowSize={9}
      contentContainerStyle={{
        paddingTop: 12,
        paddingBottom: 32,
        paddingHorizontal: side,
        maxWidth: 760,
        width: '100%',
        alignSelf: 'center',
      }}
    />
  );
}

function Reader({
  entry,
  chapterId,
  paragraph,
}: {
  entry: LibraryBook;
  chapterId: string;
  paragraph: string | undefined;
}) {
  const { t } = useTranslation();
  const { kind, wide } = useLayout();
  const tablet = kind === 'tablet';
  const bookId = entry.book.id;
  const reading = useReading(bookId);
  const theme = readerThemeFor(reading.theme, useResolvedColorScheme());
  const colors = READER_THEMES[theme];
  const open = useReadingRecent((state) => state.open);
  const state = useContentQuery(`chapter:${chapterId}`, (db) => getChapter(db, chapterId));
  const [display, setDisplay] = useState(false);
  const [contents, setContents] = useState(false);
  const [panelOpen, setPanelOpen] = useState(wide);
  const [panelTab, setPanelTab] = useState<SidePanelTab>('notes');
  const [page, setPage] = useState<PageState>({ page: 1, pages: 1, progress: 0 });

  useEffect(() => {
    open(bookId, chapterId);
  }, [open, bookId, chapterId]);

  const chapter = entry.book.chapters.find((c) => c.id === chapterId);
  const lesson = entry.lessons.find((l) => l.chapterIds.includes(chapterId));
  const { previous, next } = chapterNeighbours(entry.book.chapters, chapterId);
  const look = useMemo<ParagraphStyle>(
    () => ({
      font: reading.arabicFont,
      size: READER_SIZES.arabic[reading.size] ?? READER_SIZES.arabic[1],
      leading: READER_SPACING.arabic[reading.spacing] ?? READER_SPACING.arabic[1],
      harakat: reading.harakat,
      colors,
    }),
    [reading.arabicFont, reading.size, reading.spacing, reading.harakat, colors],
  );
  const onPage = useCallback((next: PageState) => {
    setPage((current) =>
      current.page === next.page &&
      current.pages === next.pages &&
      Math.round(current.progress * 100) === Math.round(next.progress * 100)
        ? current
        : next,
    );
  }, []);
  const go = (id: string) => {
    setContents(false);
    router.replace({ pathname: '/reader/[chapterId]', params: { chapterId: id } });
  };
  if (!chapter) return null;

  const kicker = [
    lesson ? lessonNumberLabel(lesson, t) : null,
    chapter.partCount > 1
      ? t('reader.part', { part: chapter.part, count: chapter.partCount })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const header = (
    <AppText weight="semibold" size={11} className="text-accent-ink" style={{ marginBottom: 6 }}>
      {kicker}
    </AppText>
  );

  return (
    <SchemeScope
      scheme={theme === 'dark' ? 'dark' : 'light'}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.bg }}>
        <ReaderHeader
          entry={entry}
          chapter={chapter}
          lesson={lesson}
          colors={colors}
          tablet={tablet}
          onDisplay={() => setDisplay(true)}
          onContents={() => {
            if (tablet) {
              setPanelOpen(true);
              setPanelTab('contents');
            } else setContents(true);
          }}
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((value) => !value)}
        />
      </SafeAreaView>
      <View className="flex-1 flex-row">
        <View className="flex-1">
          <QueryView
            state={state}
            render={(content) =>
              content ? (
                <ChapterText
                  content={content}
                  look={look}
                  header={header}
                  paragraph={paragraph}
                  onPage={onPage}
                />
              ) : (
                <StateView
                  kind="error"
                  title={t('reader.notFound')}
                  body={t('reader.notFoundBody')}
                />
              )
            }
          />
          <ReaderBottomBar
            previous={previous}
            next={next}
            onOpen={go}
            page={page.page}
            pages={page.pages}
            progress={page.progress}
            lesson={lesson}
            colors={colors}
          />
        </View>
        {tablet && panelOpen ? (
          <ReaderSidePanel
            entry={entry}
            chapterId={chapterId}
            tab={panelTab}
            onTabChange={setPanelTab}
            onSelect={go}
            colors={colors}
          />
        ) : null}
      </View>
      <DisplaySheet visible={display} onClose={() => setDisplay(false)} bookId={bookId} />
      {tablet ? null : (
        <Sheet visible={contents} onClose={() => setContents(false)} title={t('reader.contents')}>
          <FlatList
            data={[entry]}
            keyExtractor={(item) => item.book.id}
            renderItem={({ item }) => (
              <ContentsList entry={item} currentId={chapterId} onSelect={go} />
            )}
          />
        </Sheet>
      )}
    </SchemeScope>
  );
}

function ReaderGate({
  library,
  chapterId,
  paragraph,
}: {
  library: LibraryBook[];
  chapterId: string;
  paragraph: string | undefined;
}) {
  const { t } = useTranslation();
  const entry = library.find((b) => b.book.chapters.some((chapter) => chapter.id === chapterId));
  if (!entry) {
    return (
      <Frame>
        <StateView
          kind="error"
          title={t('reader.notFound')}
          body={t('reader.notFoundBody')}
          action={{ label: t('common.back'), onPress: () => router.back() }}
        />
      </Frame>
    );
  }
  if (entry.locked) {
    return (
      <Frame>
        <StateView
          kind="locked"
          action={{
            label: t('book.seePremium'),
            onPress: () => router.push(paywallHref({ kind: 'book', id: entry.book.id })),
          }}
        />
      </Frame>
    );
  }
  return <Reader key={chapterId} entry={entry} chapterId={chapterId} paragraph={paragraph} />;
}

/** The `/reader/<chapterId>?paragraph=<id>` route (Reader.dc.html, Tab-Reader.dc.html, AR-Reader.dc.html). */
export function ReaderScreen() {
  const { chapterId, paragraph } = useLocalSearchParams<{
    chapterId: string;
    paragraph?: string;
  }>();
  const state = useLibrary();
  return (
    <QueryView
      state={state}
      render={(library) => (
        <ReaderGate library={library} chapterId={chapterId} paragraph={paragraph} />
      )}
    />
  );
}
