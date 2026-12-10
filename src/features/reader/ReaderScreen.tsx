import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUiLanguage } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import { getChapter } from '@/content/queries';
import { htmlToPlainText } from '@/content/text/html';
import { bookmarkExcerpt, deleteBookmark, listBookmarks, toggleBookmark } from '@/db/bookmarks';
import {
  addHighlight,
  deleteHighlight,
  type Highlight,
  type HighlightColor,
  updateHighlight,
} from '@/db/highlights';
import { notifyUserDataChanged, useUserDb, useUserQuery } from '@/db/userQuery';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';
import { useSameValue } from '@/lib/useSameValue';
import { QueryView } from '@/content/QueryView';
import { useContentQuery } from '@/content/useContentQuery';
import { useLayout } from '@/lib/layout';
import { SchemeScope } from '@/theme/SchemeScope';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { lessonNumberLabel, type LibraryBook } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { NoteEditor, type NoteEditorProps } from '../notes/NoteEditor';
import { NoteSheet } from '../notes/NoteSheet';
import { paywallHref } from '../premium/access';
import type { Anchor, AppToPage, PageToApp, ScrollTarget } from './bridge';
import type { Heading } from './ContentsList';
import { DisplaySheet } from './DisplaySheet';
import { type Footnote, FootnoteSheet } from './FootnoteSheet';
import { chapterNeighbours } from './paragraphs';
import { ReaderBottomBar } from './ReaderBottomBar';
import { ReaderHeader } from './ReaderHeader';
import { type PanelTab, ReaderPanel } from './ReaderPanel';
import { readerLook } from './readerLook';
import { ReaderSelection, type ToolbarTarget } from './ReaderSelection';
import { useChapterHighlights } from './useChapterHighlights';
import { usePositionSaver } from './usePositionSaver';
import { useReadingTimer } from './useReadingTimer';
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

type PageState = {
  page: number;
  pages: number;
  progress: number;
  /** The first and last paragraphs on screen (null: nothing reported yet). */
  visible: { first: string | null; last: string | null };
};
const FIRST_PAGE: PageState = {
  page: 1,
  pages: 1,
  progress: 0,
  visible: { first: null, last: null },
};
const NO_BOOKMARKS: readonly string[] = [];

/** The note being written: on new text (from the toolbar) or on a saved highlight. */
type NoteTarget =
  { kind: 'new'; anchor: Anchor; quote: string } | { kind: 'edit'; highlight: Highlight };

/** The paragraphs from `first` to `last` in reading order (just `first` if `last` is not found). */
function paragraphsBetween(ids: readonly string[], first: string, last: string | null): string[] {
  const start = ids.indexOf(first);
  if (start < 0) return [first];
  const end = last ? ids.indexOf(last, start) : -1;
  return ids.slice(start, (end < 0 ? start : end) + 1);
}

type ReaderProps = {
  entry: LibraryBook;
  chapterId: string;
  /** Paragraph to open at (from a link). */
  paragraph: string | undefined;
  /** Paragraphs to flash once, comma-separated (from "Read in book"). */
  mark: string | undefined;
  /** A highlight to open at (from "Go to text" in the notes list). */
  highlight: string | undefined;
  /** A search to mark in the chapter (from Search). */
  find: string | undefined;
};

/** Where a highlight link opens: at the highlight, flashing its paragraph (null: not in this chapter). */
type HighlightOpening =
  { key: string; target: ScrollTarget; mark: string[] } | { key: string; target: null };

/**
 * One book in the reader. It stays mounted while the reader moves between the book's chapters, so the
 * web page is loaded once and each chapter is sent to it.
 */
function Reader({ entry, chapterId, paragraph, mark, highlight, find }: ReaderProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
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
  // Phone: notes, bookmarks and contents in a sheet. Tablet: the same beside the text.
  const [panelSheet, setPanelSheet] = useState(false);
  const [panelOpen, setPanelOpen] = useState(wide);
  const [panelTab, setPanelTab] = useState<PanelTab>('notes');
  // The page's last position report; another chapter's report counts as the first page.
  const [reported, setReported] = useState<PageState & { chapterId: string | null }>({
    ...FIRST_PAGE,
    chapterId: null,
  });
  const position = reported.chapterId === chapterId ? reported : FIRST_PAGE;
  const [footnote, setFootnote] = useState<Footnote | null>(null);
  // The selection toolbar's subject; another chapter's counts as none.
  const [toolbar, setToolbar] = useState<{ chapterId: string; target: ToolbarTarget } | null>(null);
  const toolbarTarget = toolbar?.chapterId === chapterId ? toolbar.target : null;
  const closeToolbar = useCallback(() => setToolbar(null), []);
  // The note being written; another chapter's counts as none.
  const [noteState, setNoteState] = useState<{ chapterId: string; target: NoteTarget } | null>(
    null,
  );
  const noteTarget = noteState?.chapterId === chapterId ? noteState.target : null;
  const closeNote = useCallback(() => setNoteState(null), []);
  // Phone: a sheet. Tablet: the panel's Notes tab, opened if it was closed (Tab-Reader.dc.html).
  const openNote = useCallback(
    (target: NoteTarget) => {
      setNoteState({ chapterId, target });
      if (tablet) {
        setPanelOpen(true);
        setPanelTab('notes');
      }
    },
    [chapterId, tablet],
  );
  const send = useCallback((message: AppToPage) => page.current?.send(message), []);

  const saved = useSavedPosition(chapterId);
  const savePlace = usePositionSaver(bookId, chapterId);
  // Only while the reader is in front: not on Search, Notes or the paywall opened from it.
  useReadingTimer(useIsFocused());
  const userDb = useUserDb();
  const bookmarkState = useUserQuery(`bookmarks:${chapterId}`, (db) =>
    listBookmarks(db, { chapterId }),
  );
  const bookmarkRows = bookmarkState.status === 'ready' ? bookmarkState.data : null;
  // The same array while the bookmarks are the same, so the page is sent them only when they change.
  const bookmarks = useSameValue(
    bookmarkRows ? bookmarkRows.map((row) => row.paragraphId) : NO_BOOKMARKS,
  );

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
  const { rows: highlightRows, draw: highlights } = useChapterHighlights(
    chapterId,
    content?.paragraphs ?? null,
  );
  // The chapter's sections, for Contents.
  const headings = useMemo<Heading[]>(
    () =>
      (content?.paragraphs ?? []).flatMap((p) =>
        p.kind === 'h2' || p.kind === 'h3'
          ? [{ id: p.id, level: p.kind === 'h2' ? 2 : 3, text: htmlToPlainText(p.html) }]
          : [],
      ),
    [content],
  );
  const footnotesTitle = t('reader.footnotes');
  // A highlight link waits for the chapter's highlights, then is decided once: editing highlights
  // later must not open the chapter again.
  const highlightKey = highlight ? `${chapterId}:${highlight}` : null;
  const [highlightOpening, setHighlightOpening] = useState<HighlightOpening | null>(null);
  if (highlightKey && highlightRows && highlightOpening?.key !== highlightKey) {
    const row = highlights.some((h) => h.id === highlight)
      ? highlightRows.find((h) => h.id === highlight)
      : undefined;
    setHighlightOpening(
      row
        ? {
            key: highlightKey,
            target: { highlightId: row.id },
            mark: [row.anchor.startParagraphId],
          }
        : { key: highlightKey, target: null },
    );
  }
  // undefined: still waiting; null: no highlight link.
  const opening = highlightKey
    ? highlightOpening?.key === highlightKey
      ? highlightOpening
      : undefined
    : null;
  // The chapter goes to the page once its saved place is known (read once per chapter).
  const load = useMemo<PageChapterLoad | null>(
    () =>
      content && saved !== undefined && opening !== undefined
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
            target: opening?.target ? opening.target : openingTarget(paragraph, saved),
            mark: opening?.target ? opening.mark : mark ? mark.split(',').filter(Boolean) : [],
            find: find ?? null,
          }
        : null,
    [content, saved, kicker, footnotesTitle, paragraph, mark, opening, find],
  );

  const onMessage = useCallback(
    (message: PageToApp) => {
      if (message.type === 'position' && message.chapterId === chapterId) {
        const { page: at, pages, progress, paragraphId, offset, visible } = message;
        savePlace({ paragraphId, offset, progress });
        setReported((current) =>
          current.chapterId === chapterId &&
          current.page === at &&
          current.pages === pages &&
          Math.round(current.progress * 100) === Math.round(progress * 100) &&
          current.visible.first === visible.first &&
          current.visible.last === visible.last
            ? current
            : { page: at, pages, progress, visible, chapterId },
        );
      }
      if (message.type === 'footnote') setFootnote({ number: message.number, html: message.html });
      if (message.type === 'selection') {
        const { anchor, text, rect } = message;
        if (text) setToolbar({ chapterId, target: { kind: 'selection', anchor, text, rect } });
        // An empty selection closes a selection's toolbar, not a tapped highlight's.
        else setToolbar((current) => (current?.target.kind === 'selection' ? null : current));
      }
      if (message.type === 'tapHighlight') {
        const highlight = highlightRows?.find((row) => row.id === message.id);
        if (highlight)
          setToolbar({ chapterId, target: { kind: 'highlight', highlight, rect: message.rect } });
      }
      if (message.type === 'tapNote') {
        const highlight = highlightRows?.find((row) => row.id === message.id);
        if (highlight) openNote({ kind: 'edit', highlight });
      }
    },
    [chapterId, savePlace, highlightRows, openNote],
  );
  const noteFromToolbar = useCallback(
    (target: ToolbarTarget) => {
      if (target.kind === 'highlight') openNote({ kind: 'edit', highlight: target.highlight });
      else if (target.anchor) openNote({ kind: 'new', anchor: target.anchor, quote: target.text });
    },
    [openNote],
  );

  const saveNote = async (color: HighlightColor, note: string) => {
    if (!noteTarget) return;
    try {
      // An empty note keeps a plain highlight.
      if (noteTarget.kind === 'new') {
        const { anchor } = noteTarget;
        await addHighlight(userDb, { bookId, chapterId, anchor, color, ...(note ? { note } : {}) });
      } else {
        await updateHighlight(userDb, noteTarget.highlight.id, { color, note: note || null });
      }
      notifyUserDataChanged();
      track('highlight_saved', { note: note !== '' });
      setNoteState(null);
    } catch (error) {
      reportError(error, 'reader.saveNote');
    }
  };
  const deleteNote = () => {
    if (noteTarget?.kind !== 'edit') return;
    const { id, note } = noteTarget.highlight;
    const remove = () =>
      deleteHighlight(userDb, id).then(
        () => {
          notifyUserDataChanged();
          setNoteState(null);
        },
        (error: unknown) => reportError(error, 'reader.deleteNote'),
      );
    Alert.alert(t('reader.deleteTitle'), note?.trim() ? t('reader.deleteBody') : undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('reader.toolbar.delete'), style: 'destructive', onPress: remove },
    ]);
  };
  const editor: (Omit<NoteEditorProps, 'compact' | 'title'> & { key: string }) | null = noteTarget
    ? noteTarget.kind === 'new'
      ? {
          key: `new:${noteTarget.anchor.startParagraphId}:${noteTarget.anchor.startOffset}:${noteTarget.anchor.endOffset}`,
          quote: noteTarget.quote,
          color: 0,
          note: '',
          onSave: saveNote,
          onCancel: closeNote,
        }
      : {
          key: `edit:${noteTarget.highlight.id}`,
          quote: noteTarget.highlight.anchor.quote,
          color: noteTarget.highlight.color,
          note: noteTarget.highlight.note ?? '',
          onSave: saveNote,
          onCancel: closeNote,
          onDelete: deleteNote,
        }
    : null;
  const editorTitle = noteTarget?.kind === 'edit' ? t('notes.edit') : t('notes.add');
  // The bookmark button: on when a bookmark lies on the paragraphs on screen (Reader.dc.html).
  const first = position.visible.first;
  const onScreen =
    content && first
      ? paragraphsBetween(
          content.paragraphs.map((p) => p.id),
          first,
          position.visible.last,
        )
      : [];
  const bookmarksOnScreen = onScreen.filter((id) => bookmarks.includes(id));
  const toggleBookmarkHere = async () => {
    const paragraph = content?.paragraphs.find((p) => p.id === first);
    if (!paragraph) return;
    try {
      if (bookmarksOnScreen.length > 0) {
        // Removes every bookmark on screen (the button showed them all as one).
        for (const row of bookmarkRows ?? [])
          if (bookmarksOnScreen.includes(row.paragraphId)) await deleteBookmark(userDb, row.id);
      } else {
        await toggleBookmark(userDb, {
          bookId,
          chapterId,
          paragraphId: paragraph.id,
          excerpt: bookmarkExcerpt(paragraph.html),
        });
      }
      notifyUserDataChanged();
    } catch (error) {
      reportError(error, 'reader.bookmark');
    }
  };

  const go = (id: string) => {
    setPanelSheet(false);
    // Same screen, same web page: only the chapter changes (Back still returns to the book).
    router.setParams({
      chapterId: id,
      find: undefined,
      paragraph: undefined,
      mark: undefined,
      highlight: undefined,
    });
  };
  const panelProps = {
    entry,
    chapterId,
    tab: panelTab,
    onTabChange: setPanelTab,
    onSelectChapter: go,
    headings,
    onSelectHeading: (paragraphId: string) => {
      setPanelSheet(false);
      send({ type: 'scrollTo', target: { paragraphId, offset: 0 } });
    },
    highlights: highlightRows,
    bookmarks: bookmarkRows,
    // Tapping a note or bookmark scrolls the page to it (closing the phone's sheet first).
    onOpenHighlight: (highlight: Highlight) => {
      setPanelSheet(false);
      send({ type: 'scrollTo', target: { highlightId: highlight.id } });
    },
    onOpenBookmark: (paragraphId: string) => {
      setPanelSheet(false);
      send({ type: 'scrollTo', target: { paragraphId, offset: 0 } });
    },
    onAllNotes: () => {
      setPanelSheet(false);
      router.push({ pathname: '/notes', params: { book: bookId } });
    },
    colors,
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
          bookmarked={bookmarksOnScreen.length > 0}
          onBookmark={first && bookmarkRows ? toggleBookmarkHere : null}
          onContents={() => {
            if (tablet) {
              setPanelOpen(true);
              setPanelTab('contents');
            } else {
              setPanelTab('contents');
              setPanelSheet(true);
            }
          }}
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((value) => !value)}
        />
      </SafeAreaView>
      <View className="flex-1 flex-row">
        <View className="flex-1">
          <View className="flex-1">
            <ReaderWebView
              ref={page}
              chapter={load}
              look={look}
              bookmarks={bookmarks}
              highlights={highlights}
              onMessage={onMessage}
            />
            <ReaderSelection
              bookId={bookId}
              chapterId={chapterId}
              target={toolbarTarget}
              onClose={closeToolbar}
              send={send}
              onNote={noteFromToolbar}
            />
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
          <ReaderPanel
            variant="side"
            {...panelProps}
            editor={
              editor ? (
                <NoteEditor
                  {...editor}
                  key={editor.key}
                  compact
                  title={noteTarget?.kind === 'edit' ? t('notes.edit') : t('notes.newNote')}
                />
              ) : undefined
            }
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
        <Sheet
          visible={panelSheet}
          onClose={() => setPanelSheet(false)}
          title={entry.book.titles[language]}
          scroll={false}
        >
          <ReaderPanel variant="sheet" {...panelProps} />
        </Sheet>
      )}
      {!tablet && editor ? (
        <NoteSheet {...editor} key={editor.key} visible title={editorTitle} />
      ) : null}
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
 * The `/reader/<chapterId>?paragraph=<id>&mark=<ids>` (or `?highlight=<id>`, or `?paragraph=<id>&find=<words>` from Search) route (Reader.dc.html, Tab-Reader.dc.html,
 * AR-Reader.dc.html).
 */
export function ReaderScreen() {
  const { chapterId, paragraph, mark, highlight, find } = useLocalSearchParams<{
    chapterId: string;
    paragraph?: string;
    mark?: string;
    highlight?: string;
    find?: string;
  }>();
  const state = useLibrary();
  return (
    <QueryView
      state={state}
      render={(library) => (
        <ReaderGate
          library={library}
          chapterId={chapterId}
          paragraph={paragraph}
          mark={mark}
          highlight={highlight}
          find={find}
        />
      )}
    />
  );
}
