import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, SectionList, TextInput, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { FilterChip } from '@/components/Chip';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { useContentDb } from '@/content/ContentProvider';
import { QueryView } from '@/content/QueryView';
import { useUserQuery } from '@/db/userQuery';
import { textAlignFor } from '@/lib/bidi';
import { uiFontFamily } from '@/theme/fonts';
import { HIGHLIGHT_COLOURS, READER_SWATCHES } from '@/theme/reader';
import { useColors } from '@/theme/useColors';

import { type LibraryBook, lessonNumberLabel, lessonTitle } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { BookmarkRow } from './BookmarkRow';
import { NoteCard } from './NoteCard';
import {
  countByFilter,
  filterNotes,
  groupByLesson,
  loadNotes,
  type NoteGroup,
  type NoteItem,
  type NotesFilter,
} from './notesList';

const FILTERS: readonly NotesFilter[] = ['all', 'withNote', 'highlights', 'bookmarks'];

/**
 * Notes, highlights and bookmarks (Notes.dc.html): `/notes?book=<id>` for one book, `/notes` for every
 * book (the book's name then starts each group title). Filters, colours and a search narrow the list.
 */
export function NotesScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const { book } = useLocalSearchParams<{ book?: string }>();
  const state = useLibrary();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const closeSearch = () => {
    setSearching(false);
    setQuery('');
  };
  return (
    <Screen edges={['top', 'bottom']} scroll={false}>
      <QueryView
        state={state}
        render={(library) => {
          const entry = library.find((b) => b.book.id === book);
          return (
            <View className="flex-1">
              <ScreenHeader
                title={t('notes.title')}
                subtitle={entry ? entry.book.titles[language] : t('notes.allBooks')}
                actions={
                  searching ? null : (
                    <IconButton
                      icon="search"
                      label={t('notes.search')}
                      onPress={() => setSearching(true)}
                    />
                  )
                }
              />
              {searching ? (
                <SearchField query={query} onChange={setQuery} onClose={closeSearch} />
              ) : null}
              <NotesBody library={library} entry={entry} query={query} />
            </View>
          );
        }}
      />
    </Screen>
  );
}

function SearchField({
  query,
  onChange,
  onClose,
}: {
  query: string;
  onChange: (query: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  return (
    <View
      className="flex-row items-center border border-line bg-surface"
      style={{ borderRadius: 12, marginTop: 8, paddingStart: 12, gap: 4 }}
    >
      <TextInput
        accessibilityLabel={t('notes.searchPlaceholder')}
        placeholder={t('notes.searchPlaceholder')}
        placeholderTextColor={colors.ink2}
        value={query}
        onChangeText={onChange}
        autoFocus
        returnKeyType="search"
        underlineColorAndroid="transparent"
        style={{
          flex: 1,
          minHeight: 44,
          color: colors.ink,
          fontSize: 15,
          fontFamily: uiFontFamily(language, 'regular'),
          textAlign: textAlignFor(query),
        }}
      />
      <IconButton icon="close" label={t('notes.closeSearch')} onPress={onClose} />
    </View>
  );
}

function NotesBody({
  library,
  entry,
  query,
}: {
  library: LibraryBook[];
  entry: LibraryBook | undefined;
  query: string;
}) {
  const contentDb = useContentDb();
  const bookId = entry?.book.id;
  const state = useUserQuery(`notes:${bookId ?? '*'}`, (db) =>
    loadNotes(db, contentDb, library, bookId),
  );
  return (
    <QueryView
      state={state}
      render={(items) => <NotesList items={items} allBooks={!entry} query={query} />}
    />
  );
}

function NotesList({
  items,
  allBooks,
  query,
}: {
  items: NoteItem[];
  allBooks: boolean;
  query: string;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  const [filter, setFilter] = useState<NotesFilter>('all');
  const [picked, setPicked] = useState<readonly number[]>([]);
  // One "now" per visit, so "Today" and "Yesterday" don't change while the list is open.
  const [now] = useState(Date.now);
  const counts = useMemo(() => countByFilter(items), [items]);
  const groups = useMemo(
    () => groupByLesson(filterNotes(items, { filter, colors: picked, query })),
    [items, filter, picked, query],
  );
  const groupTitle = (group: NoteGroup) => {
    const place = group.lesson
      ? `${lessonNumberLabel(group.lesson, t)} · ${lessonTitle(group.lesson, language)}`
      : t('notes.changed');
    return allBooks ? `${group.entry.book.titles[language]} · ${place}` : place;
  };
  const filters = (
    <View style={{ gap: 12, paddingTop: 12, paddingBottom: 8 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {FILTERS.map((item) => (
          <FilterChip
            key={item}
            label={t(`notes.${item}`, { count: counts[item] })}
            selected={filter === item}
            onPress={() => setFilter(item)}
          />
        ))}
      </ScrollView>
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <AppText size={12} className="text-ink2">
          {t('notes.colour')}
        </AppText>
        {HIGHLIGHT_COLOURS.map((colour, index) => {
          const checked = picked.includes(index);
          return (
            <Tap
              key={colour}
              label={t(`notes.${colour}`)}
              role="checkbox"
              checked={checked}
              onPress={() =>
                setPicked((list) => (checked ? list.filter((c) => c !== index) : [...list, index]))
              }
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: READER_SWATCHES[index],
                borderWidth: checked ? 2 : 0,
                borderColor: colors.primary,
              }}
            />
          );
        })}
      </View>
    </View>
  );
  return (
    <SectionList
      testID="notes-list"
      sections={groups.map((group) => ({ key: group.key, group, data: group.items }))}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={filters}
      renderSectionHeader={({ section }) => (
        <AppText
          weight="semibold"
          size={13}
          className="text-ink2"
          style={{ paddingTop: 16, paddingBottom: 8 }}
        >
          {groupTitle(section.group)}
        </AppText>
      )}
      renderItem={({ item }) =>
        item.kind === 'highlight' ? (
          <NoteCard item={item} now={now} />
        ) : (
          <BookmarkRow item={item} now={now} />
        )
      }
      ItemSeparatorComponent={Gap}
      ListEmptyComponent={
        <View style={{ paddingTop: 48 }}>
          {items.length === 0 ? (
            <StateView
              kind="empty"
              icon="note"
              title={t('notes.empty')}
              body={t('notes.emptyBody')}
              compact
            />
          ) : (
            <StateView kind="empty" icon="search" title={t('notes.nothingMatches')} compact />
          )}
        </View>
      }
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

function Gap() {
  return <View style={{ height: 10 }} />;
}
