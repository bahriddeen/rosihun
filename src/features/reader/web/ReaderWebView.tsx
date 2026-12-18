import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import type { WebViewMessageEvent } from 'react-native-webview';

import { StateView } from '@/components/StateView';
import { reportError } from '@/lib/reportError';

import {
  type AppToPage,
  type PageHighlight,
  type PageToApp,
  parsePageMessage,
  type ReaderLook,
  type ScrollTarget,
  toPageScript,
} from '../bridge';
import { pagePlatformProps } from './platformProps';
import { type PreparedPage, preparedPage } from './preparePage';
import { READER_PAGE_VERSION } from './readerPage.generated';
import { selectionMenuProps } from './selectionMenu';
import { TypedWebView, type TypedWebViewRef } from './typedWebView';

/**
 * A chapter for the page: the `load` message without its look, bookmarks and highlights, which can
 * change while the chapter is open and are sent on their own.
 */
export type PageChapterLoad = Omit<
  Extract<AppToPage, { type: 'load' }>,
  'type' | 'look' | 'bookmarks' | 'highlights'
>;

/** Sends a message to the page (scrollTo, clearSelection…); dropped while the page is not ready. */
export type ReaderPageHandle = { send: (message: AppToPage) => void };

export type ReaderWebViewProps = {
  /** The chapter to show; null while it is loading. A new object loads it into the same page. */
  chapter: PageChapterLoad | null;
  look: ReaderLook;
  /** Bookmarked paragraphs of the chapter (a new array sends `bookmarks`). */
  bookmarks: readonly string[];
  /** The chapter's highlights, found in its text (a new array sends `highlights`). */
  highlights: readonly PageHighlight[];
  onMessage: (message: PageToApp) => void;
  ref?: Ref<ReaderPageHandle>;
  testID?: string;
};

/** What the page has been sent since it said `ready`. */
type Sent = {
  chapter: PageChapterLoad | null;
  look: ReaderLook | null;
  bookmarks: readonly string[] | null;
  highlights: readonly PageHighlight[] | null;
};
const NOTHING_SENT: Sent = { chapter: null, look: null, bookmarks: null, highlights: null };

type PageState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; page: PreparedPage };

/** Only the page itself may load: links inside the book text do not navigate the web view. */
function isThePage(url: string, page: PreparedPage): boolean {
  return url === page.uri || url.endsWith(`/reader/${READER_PAGE_VERSION}/index.html`);
}

/**
 * The web view with the reader page (reader-web/). It loads the page once and keeps it: a chapter
 * change sends `load`, a display change sends `look`; nothing reloads the page. Until the page has
 * said `ready`, nothing is sent; then it gets the current chapter and look.
 */
export function ReaderWebView({
  chapter,
  look,
  bookmarks,
  highlights,
  onMessage,
  ref,
  testID = 'reader-page',
}: ReaderWebViewProps) {
  const { t } = useTranslation();
  const web = useRef<TypedWebViewRef>(null);
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // A new key starts a fresh web view (after the system ended the page's process).
  const [instance, setInstance] = useState(0);
  const ready = useRef(false);
  const sent = useRef<Sent>(NOTHING_SENT);
  // The chapter an earlier page showed and where its reader last was: a fresh page (after the system
  // ended or reloaded it) opens there, not where the chapter was opened, and flashes nothing again.
  const shown = useRef<PageChapterLoad | null>(null);
  const place = useRef<{ chapterId: string; target: ScrollTarget } | null>(null);

  useEffect(() => {
    let cancelled = false;
    preparedPage().then(
      (page) => {
        if (!cancelled) setState({ status: 'ready', page });
      },
      (error: unknown) => {
        reportError(error, 'reader.page');
        if (!cancelled) setState({ status: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const send = useCallback((message: AppToPage) => {
    if (ready.current) web.current?.injectJavaScript(toPageScript(message));
  }, []);
  useImperativeHandle(ref, () => ({ send }), [send]);

  /** Brings the page up to date: the chapter when it changed (with all the rest), else what changed. */
  const sync = useCallback(() => {
    if (!ready.current) return;
    if (chapter && chapter !== sent.current.chapter) {
      const again = chapter === shown.current && place.current?.chapterId === chapter.chapterId;
      shown.current = chapter;
      send({
        type: 'load',
        ...chapter,
        ...(again && place.current ? { target: place.current.target, mark: [] } : {}),
        look,
        bookmarks: [...bookmarks],
        highlights: [...highlights],
      });
      sent.current = { chapter, look, bookmarks, highlights };
      return;
    }
    if (!sent.current.chapter) return;
    if (look !== sent.current.look) {
      send({ type: 'look', look });
      sent.current = { ...sent.current, look };
    }
    if (bookmarks !== sent.current.bookmarks) {
      send({ type: 'bookmarks', paragraphIds: [...bookmarks] });
      sent.current = { ...sent.current, bookmarks };
    }
    if (highlights !== sent.current.highlights) {
      send({ type: 'highlights', highlights: [...highlights] });
      sent.current = { ...sent.current, highlights };
    }
  }, [chapter, look, bookmarks, highlights, send]);

  useEffect(sync, [sync]);

  const restart = () => {
    ready.current = false;
    sent.current = NOTHING_SENT;
    setInstance((n) => n + 1);
  };

  const onPageMessage = (event: WebViewMessageEvent) => {
    const message = parsePageMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'ready') {
      // A fresh page (first load, or reloaded by the system) has nothing on it yet.
      ready.current = true;
      sent.current = NOTHING_SENT;
      sync();
    }
    if (message.type === 'position')
      place.current = {
        chapterId: message.chapterId,
        target:
          message.paragraphId !== null
            ? { paragraphId: message.paragraphId, offset: message.offset }
            : { progress: message.progress },
      };
    if (message.type === 'error') reportError(new Error(message.message), 'reader.pageScript');
    onMessage(message);
  };

  if (state.status !== 'ready') {
    return (
      <View style={{ flex: 1, backgroundColor: look.colors.bg }}>
        {state.status === 'loading' ? (
          <StateView kind="loading" />
        ) : (
          <StateView
            kind="error"
            action={{
              label: t('common.retry'),
              onPress: () => {
                setState({ status: 'loading' });
                setAttempt((n) => n + 1);
              },
            }}
          />
        )}
      </View>
    );
  }

  const { page } = state;
  const os = Platform.OS === 'ios' ? 'ios' : 'android';
  return (
    <TypedWebView
      key={instance}
      ref={web}
      testID={testID}
      source={{ uri: page.uri }}
      originWhitelist={['file://*']}
      onShouldStartLoadWithRequest={(request) => isThePage(request.url, page)}
      webviewDebuggingEnabled={__DEV__}
      onMessage={onPageMessage}
      onError={(event) => {
        // The page's files are gone (the system cleared the cache): Retry prepares them again (R3).
        reportError(new Error(event.nativeEvent.description), 'reader.pageLoad');
        ready.current = false;
        setState({ status: 'error' });
      }}
      onContentProcessDidTerminate={restart}
      onRenderProcessGone={restart}
      style={{ flex: 1, backgroundColor: look.colors.bg }}
      {...pagePlatformProps(os, page.folder)}
      {...selectionMenuProps(os)}
    />
  );
}
