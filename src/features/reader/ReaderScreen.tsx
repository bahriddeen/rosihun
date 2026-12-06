import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import { getChapter } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import { useContentQuery } from '@/content/useContentQuery';
import { useLayout } from '@/lib/layout';
import { SchemeScope } from '@/theme/SchemeScope';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { lessonNumberLabel, type LibraryBook } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { paywallHref } from '../premium/access';
import type { PageToApp, ScrollTarget } from './bridge';
import { ContentsList } from './ContentsList';
import { DisplaySheet } from './DisplaySheet';
import { type Footnote, FootnoteSheet } from './FootnoteSheet';
import { chapterNeighbours } from './paragraphs';
import { ReaderBottomBar } from './ReaderBottomBar';
import { ReaderHeader } from './ReaderHeader';
import { readerLook } from './readerLook';
import { ReaderSidePanel, type SidePanelTab } from './ReaderSidePanel';
import { usePositionSaver } from './usePositionSaver';
import { useReading } from './useReading';
import { type SavedPlace, useSavedPosition } from './useSavedPosition';
import { type PageChapterLoad, type ReaderPageHandle, ReaderWebView } from './web/ReaderWebView';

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

/** Where a chapter opens: the paragraph of a link, else the saved place, else the top. */
function openingTarget(paragraph: string | undefined, saved: SavedPlace): ScrollTarget | null {
  if (paragraph) return { paragraphId: paragraph, offset: 0 };
  if (saved?.paragraphId) return { paragraphId: saved.paragraphId, offset: saved.offset };
  if (saved && saved.progress > 0) return { progress: saved.progress };
  return null;
}

type PageState = { page: number; pages: number; progress: number };
const FIRST_PAGE: PageState = { page: 1, pages: 1, progress: 0 };

type ReaderProps = {
  entry: LibraryBook;
  chapterId: string;
  /** Paragraph to open at (from a link). */
  paragraph: string | undefined;
  /** Paragraphs to flash once, comma-separated (from "Read in book"). */
  mark: string | undefined;
};

/**
 * One book in the reader. It stays mounted while the reader moves between the book's chapters, so the
 * web page is loaded once and each chapter is sent to it.
 */
function Reader({ entry, chapterId, paragraph, mark }: ReaderProps) {
  const { t } = useTranslation();
  const { kind, wide } = useLayout();
  const tablet = kind === 'tablet';
  const bookId = entry.book.id;
  const reading = useReading(bookId);
  const appScheme = useResolvedColorScheme();
  const look = useMemo(
    () => readerLook(reading, appScheme, { kind, wide }),
    [reading, appScheme, kind, wide],
  );
  const { colors, theme } = look;
  const state = useContentQuery(`chapter:${chapterId}`, (db) => getChapter(db, chapterId));
  const page = useRef<ReaderPageHandle>(null);
  const [display, setDisplay] = useState(false);
  const [contents, setContents] = useState(false);
  const [panelOpen, setPanelOpen] = useState(wide);
  const [panelTab, setPanelTab] = useState<SidePanelTab>('notes');
  // The page's last position report; another chapter's report counts as the first page.
  const [reported, setReported] = useState<PageState & { chapterId: string | null }>({
    ...FIRST_PAGE,
    chapterId: null,
  });
  const position = reported.chapterId === chapterId ? reported : FIRST_PAGE;
  const [footnote, setFootnote] = useState<Footnote | null>(null);

  const saved = useSavedPosition(chapterId);
  const savePlace = usePositionSaver(bookId, chapterId);

  const chapter = entry.book.chapters.find((c) => c.id === chapterId);
  const lesson = entry.lessons.find((l) => l.chapterIds.includes(chapterId));
  const { previous, next } = chapterNeighbours(entry.book.chapters, chapterId);
  const kicker = [
    lesson ? lessonNumberLabel(lesson, t) : null,
    chapter && chapter.partCount > 1
      ? t('reader.part', { part: chapter.part, count: chapter.partCount })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const content = state.status === 'ready' ? state.data : null;
  const footnotesTitle = t('reader.footnotes');
  // The chapter goes to the page once its saved place is known (read once per chapter).
  const load = useMemo<PageChapterLoad | null>(
    () =>
      content && saved !== undefined
        ? {
            chapterId: content.id,
            kicker,
            footnotesTitle,
            paragraphs: content.paragraphs.map(({ id, kind: paragraphKind, html }) => ({
              id,
              kind: paragraphKind,
              html,
            })),
            notesHtml: content.notesHtml,
            highlights: [],
            bookmarks: [],
            target: openingTarget(paragraph, saved),
            mark: mark ? mark.split(',').filter(Boolean) : [],
            find: null,
          }
        : null,
    [content, saved, kicker, footnotesTitle, paragraph, mark],
  );

  const onMessage = useCallback(
    (message: PageToApp) => {
      if (message.type === 'position' && message.chapterId === chapterId) {
        const { page: at, pages, progress, paragraphId, offset } = message;
        savePlace({ paragraphId, offset, progress });
        setReported((current) =>
          current.chapterId === chapterId &&
          current.page === at &&
          current.pages === pages &&
          Math.round(current.progress * 100) === Math.round(progress * 100)
            ? current
            : { page: at, pages, progress, chapterId },
        );
      }
      if (message.type === 'footnote') setFootnote({ number: message.number, html: message.html });
    },
    [chapterId, savePlace],
  );
  const go = (id: string) => {
    setContents(false);
    // Same screen, same web page: only the chapter changes (Back still returns to the book).
    router.setParams({ chapterId: id, paragraph: undefined, mark: undefined });
  };
  if (!chapter) return null;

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
          <View className="flex-1">
            <ReaderWebView ref={page} chapter={load} look={look} onMessage={onMessage} />
            {state.status === 'ready' && content ? null : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
                <QueryView
                  state={state}
                  render={() => (
                    <StateView
                      kind="error"
                      title={t('reader.notFound')}
                      body={t('reader.notFoundBody')}
                    />
                  )}
                />
              </View>
            )}
          </View>
          <ReaderBottomBar
            previous={previous}
            next={next}
            onOpen={go}
            page={position.page}
            pages={position.pages}
            progress={position.progress}
            onSeek={(progress) => page.current?.send({ type: 'scrollTo', target: { progress } })}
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
      <FootnoteSheet
        footnote={footnote}
        harakat={reading.harakat}
        onClose={() => setFootnote(null)}
      />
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
  ...params
}: { library: LibraryBook[] } & Omit<ReaderProps, 'entry'>) {
  const { t } = useTranslation();
  const entry = library.find((b) =>
    b.book.chapters.some((chapter) => chapter.id === params.chapterId),
  );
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
  // Keyed by book: moving between chapters of the book keeps the reader and its web page.
  return <Reader key={entry.book.id} entry={entry} {...params} />;
}

/**
 * The `/reader/<chapterId>?paragraph=<id>&mark=<ids>` route (Reader.dc.html, Tab-Reader.dc.html,
 * AR-Reader.dc.html).
 */
export function ReaderScreen() {
  const { chapterId, paragraph, mark } = useLocalSearchParams<{
    chapterId: string;
    paragraph?: string;
    mark?: string;
  }>();
  const state = useLibrary();
  return (
    <QueryView
      state={state}
      render={(library) => (
        <ReaderGate library={library} chapterId={chapterId} paragraph={paragraph} mark={mark} />
      )}
    />
  );
}
