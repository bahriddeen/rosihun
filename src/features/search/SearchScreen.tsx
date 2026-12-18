import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, TextInput, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { FilterChip, PremiumTag } from '@/components/Chip';
import { Cover } from '@/components/Cover';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import type { BookSearchHit } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import { useContentQuery } from '@/content/useContentQuery';
import { arabicTextAlign, textAlignFor } from '@/lib/bidi';
import { uiFontFamily } from '@/theme/fonts';
import { READER_THEMES } from '@/theme/reader';
import { useColors } from '@/theme/useColors';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { type Lesson, lessonNumberLabel, lessonTitle, type LibraryBook } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { paywallHref } from '../premium/access';
import { usePremium } from '../premium/usePremium';
import {
  isSearchable,
  scriptOf,
  searchAll,
  type SearchResults,
  snippet,
  termLine,
  type TermHit,
} from './search';

/** How long the screen waits after the last letter typed before it searches. */
const TYPING_PAUSE_MS = 250;

type Row =
  | { type: 'section'; key: string; title: string }
  | { type: 'lesson'; key: string; lesson: Lesson; book: LibraryBook }
  | { type: 'book'; key: string; book: LibraryBook }
  | { type: 'hit'; key: string; hit: BookSearchHit; book: LibraryBook }
  | { type: 'term'; key: string; term: TermHit };

/** The results as one list: Lessons, In the books (each book under its own heading), Terms. */
function rowsOf(
  results: SearchResults,
  t: (key: 'search.lessons' | 'search.inBooks' | 'search.terms') => string,
): Row[] {
  const rows: Row[] = [];
  if (results.lessons.length > 0) {
    rows.push({ type: 'section', key: 's:lessons', title: t('search.lessons') });
    for (const { lesson, book } of results.lessons)
      rows.push({ type: 'lesson', key: `l:${book.book.id}:${lesson.kitabId}`, lesson, book });
  }
  if (results.text.length > 0) {
    rows.push({ type: 'section', key: 's:text', title: t('search.inBooks') });
    for (const { book, hits } of results.text) {
      rows.push({ type: 'book', key: `b:${book.book.id}`, book });
      for (const hit of hits) rows.push({ type: 'hit', key: `h:${hit.paragraphId}`, hit, book });
    }
  }
  if (results.terms.length > 0) {
    rows.push({ type: 'section', key: 's:terms', title: t('search.terms') });
    for (const term of results.terms) rows.push({ type: 'term', key: `t:${term.id}`, term });
  }
  return rows;
}

/**
 * Search (PLAN.md §3.4): the books' text, the lessons and the fiqh terms, whatever the harakat and
 * Uzbek spelling. From a book (`?book=<id>`) it searches that book until "All books" is chosen.
 */
export function SearchScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  const { book } = useLocalSearchParams<{ book?: string }>();
  const [query, setQuery] = useState('');
  const [typed, setTyped] = useState('');
  const [scope, setScope] = useState<string | null>(book ?? null);
  useEffect(() => {
    const timer = setTimeout(() => setTyped(query.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [query]);
  const state = useLibrary();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen scroll={false}>
      <View className="mt-2 flex-row items-center gap-1" style={{ marginStart: -12 }}>
        <IconButton icon="back" label={t('common.back')} onPress={back} />
        <View
          className="flex-1 flex-row items-center gap-2 rounded-full border border-line bg-surface px-3.5"
          style={{ height: 44 }}
        >
          <Icon name="search" size={18} tone="ink2" />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            accessibilityLabel={t('library.searchLabel')}
            placeholder={t('home.searchPlaceholder')}
            placeholderTextColor={colors.ink2}
            underlineColorAndroid="transparent"
            className="flex-1"
            style={{
              fontFamily: uiFontFamily(language, 'regular'),
              fontSize: 15,
              color: colors.ink,
              textAlign: textAlignFor(query),
            }}
          />
        </View>
      </View>
      <QueryView
        state={state}
        render={(library) => {
          const entry = library.find((b) => b.book.id === book);
          return (
            <View className="flex-1">
              {entry ? (
                <View accessibilityLabel={t('search.scope')}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ gap: 8, paddingTop: 12 }}
                  >
                    <FilterChip
                      label={t('search.allBooks')}
                      selected={scope === null}
                      onPress={() => setScope(null)}
                    />
                    <FilterChip
                      label={entry.book.titles[language]}
                      selected={scope === entry.book.id}
                      onPress={() => setScope(entry.book.id)}
                    />
                  </ScrollView>
                </View>
              ) : null}
              {isSearchable(typed) ? (
                <Results library={library} query={typed} bookId={entry ? scope : null} />
              ) : (
                <StateView
                  kind="empty"
                  icon="search"
                  title={t('search.hint')}
                  body={t('search.hintBody')}
                />
              )}
            </View>
          );
        }}
      />
    </Screen>
  );
}

function Results({
  library,
  query,
  bookId,
}: {
  library: LibraryBook[];
  query: string;
  bookId: string | null;
}) {
  const language = useUiLanguage();
  const premium = usePremium();
  const state = useContentQuery(
    `search:${bookId ?? '*'}:${language}:${premium ? 'premium' : 'free'}:${query}`,
    (db) => searchAll(db, library, query, language, { bookId: bookId ?? undefined, premium }),
  );
  return (
    <QueryView state={state} render={(results) => <ResultList results={results} query={query} />} />
  );
}

function ResultList({ results, query }: { results: SearchResults; query: string }) {
  const { t } = useTranslation();
  const rows = useMemo(() => rowsOf(results, t), [results, t]);
  if (rows.length === 0)
    return (
      <StateView
        kind="empty"
        icon="search"
        title={t('search.noResults')}
        body={t('search.noResultsBody')}
      />
    );
  return (
    <FlatList
      testID="search-results"
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={({ item }) => <ResultRow row={item} query={query} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

function ResultRow({ row, query }: { row: Row; query: string }) {
  switch (row.type) {
    case 'section':
      return (
        <AppText
          accessibilityRole="header"
          weight="semibold"
          size={13}
          className="text-ink2"
          style={{ paddingTop: 20, paddingBottom: 6 }}
        >
          {row.title}
        </AppText>
      );
    case 'lesson':
      return <LessonHit lesson={row.lesson} book={row.book} />;
    case 'book':
      return <BookHeading book={row.book} />;
    case 'hit':
      return <TextHit hit={row.hit} book={row.book} query={query} />;
    case 'term':
      return <TermRow term={row.term} />;
  }
}

function LessonHit({ lesson, book }: { lesson: Lesson; book: LibraryBook }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const name = `${lessonNumberLabel(lesson, t)}, ${lessonTitle(lesson, language)}`;
  const open = () => {
    if (book.locked) router.push(paywallHref({ kind: 'book', id: book.book.id }));
    else
      router.push({
        pathname: '/reader/[chapterId]',
        params: { chapterId: lesson.firstChapterId },
      });
  };
  return (
    <Tap
      testID={`search-lesson-${lesson.kitabId}`}
      label={`${name}, ${book.book.titles[language]}`}
      onPress={open}
      className="border-b border-line"
      style={{ paddingVertical: 10, gap: 2 }}
    >
      <AppText weight="medium" size={15} className="text-ink">
        {name}
      </AppText>
      <AppText size={12} className="text-ink2">
        {book.book.titles[language]}
      </AppText>
    </Tap>
  );
}

function BookHeading({ book }: { book: LibraryBook }) {
  const language = useUiLanguage();
  return (
    <View
      testID={`search-book-${book.book.id}`}
      className="flex-row items-center"
      style={{ gap: 10, paddingTop: 8, paddingBottom: 4 }}
    >
      <Cover bookId={book.book.id} width={24} locked={book.locked} />
      <AppText weight="semibold" size={14} className="flex-1 text-ink">
        {book.book.titles[language]}
      </AppText>
      {book.locked ? (
        <View>
          <PremiumTag />
        </View>
      ) : null}
    </View>
  );
}

function TextHit({ hit, book, query }: { hit: BookSearchHit; book: LibraryBook; query: string }) {
  const { t } = useTranslation();
  const colors = useColors();
  const scheme = useResolvedColorScheme();
  const lesson = book.lessons.find((l) => l.chapterIds.includes(hit.chapterId));
  const where = lesson ? lessonNumberLabel(lesson, t) : '';
  const found = snippet(hit.text, query, scriptOf(query));
  // A locked (Premium) book shows only the words found, not its text around them (R7).
  const { before, match, after } = book.locked ? { ...found, before: '…', after: '…' } : found;
  const open = () => {
    if (book.locked) router.push(paywallHref({ kind: 'book', id: book.book.id }));
    else
      router.push({
        pathname: '/reader/[chapterId]',
        params: { chapterId: hit.chapterId, paragraph: hit.paragraphId, find: query },
      });
  };
  return (
    <Tap
      testID={`search-hit-${hit.paragraphId}`}
      label={[where, `${before}${match}${after}`].filter(Boolean).join(': ')}
      onPress={open}
      className="border-b border-line"
      style={{ paddingVertical: 10, gap: 4 }}
    >
      {where ? (
        <AppText size={12} className="text-ink2">
          {where}
        </AppText>
      ) : null}
      <ArabicText
        font="naskh"
        size={17}
        leading={1.8}
        numberOfLines={3}
        style={{ color: colors.ink }}
      >
        {before}
        <ArabicText
          font="naskh"
          size={17}
          leading={1.8}
          style={{
            color: colors.ink,
            backgroundColor: READER_THEMES[scheme === 'dark' ? 'dark' : 'light'].highlights[0],
          }}
        >
          {match}
        </ArabicText>
        {after}
      </ArabicText>
    </Tap>
  );
}

function TermRow({ term }: { term: TermHit }) {
  const language = useUiLanguage();
  // An Arabic side in a Latin app lines up on the right, like other Arabic text.
  const align = term.lang !== language ? { textAlign: arabicTextAlign() } : undefined;
  const content = (
    <>
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <AppText weight="medium" size={15} className="flex-1 text-ink" style={align}>
          {termLine(term.front, term.lang)}
        </AppText>
        {term.locked ? (
          <View>
            <PremiumTag />
          </View>
        ) : null}
      </View>
      {term.locked ? null : (
        <AppText size={14} className="text-ink2" style={align}>
          {termLine(term.back, term.lang)}
        </AppText>
      )}
    </>
  );
  const style = { paddingVertical: 10, gap: 2 };
  // Flashcard study comes in Phase 5: an open term shows its back here; a locked one opens the paywall.
  return term.locked ? (
    <Tap
      testID={`search-term-${term.id}`}
      label={termLine(term.front, term.lang)}
      onPress={() => router.push(paywallHref({ kind: 'fiqh', chapter: term.chapter }))}
      className="border-b border-line"
      style={style}
    >
      {content}
    </Tap>
  ) : (
    <View testID={`search-term-${term.id}`} className="border-b border-line" style={style}>
      {content}
    </View>
  );
}
