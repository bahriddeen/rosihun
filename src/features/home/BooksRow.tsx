import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Cover } from '@/components/Cover';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { useLayout } from '@/lib/layout';
import type { ReadingRecentValues } from '@/stores/readingRecent';

import type { LibraryBook } from '../library/library';
import { bookProgress } from './home';
import { openBook } from './openBook';

function BookTile({
  entry,
  width,
  recent,
}: {
  entry: LibraryBook;
  width: number;
  recent: ReadingRecentValues;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const layout = useLayout();
  const title = entry.book.titles[language];
  const lastChapter = recent.byBook[entry.book.id];
  const where = lastChapter ? bookProgress(entry, lastChapter) : null;
  const sub = entry.locked
    ? t('tags.premium')
    : where
      ? t('home.percentRead', { percent: Math.round(where.progress * 100) })
      : t('home.notStarted');
  const badge = Math.round(width * 0.27);
  return (
    <Tap
      label={entry.locked ? t('home.lockedBook', { title }) : title}
      onPress={() => openBook(entry, layout)}
      style={{ width, gap: 6 }}
    >
      <View>
        <Cover bookId={entry.book.id} width={width} locked={entry.locked} />
        {entry.locked ? (
          <View
            className="absolute items-center justify-center bg-surface2"
            style={{ top: 6, end: 6, width: badge, height: badge, borderRadius: badge / 2 }}
          >
            <Icon name="lock" size={Math.round(badge * 0.55)} tone="accentInk" />
          </View>
        ) : null}
      </View>
      <AppText
        weight="semibold"
        size={width > 110 ? 14 : 13}
        leading={1.25}
        className="text-ink"
        numberOfLines={2}
      >
        {title}
      </AppText>
      <AppText
        weight={entry.locked ? 'semibold' : 'regular'}
        size={width > 110 ? 12 : 11}
        className={entry.locked ? 'text-accent-ink' : 'text-ink2'}
      >
        {sub}
      </AppText>
    </Tap>
  );
}

export type BooksRowProps = { library: readonly LibraryBook[]; recent: ReadingRecentValues };

/** Phone: a horizontal row of 96 pt covers (Home.dc.html). */
export function BooksRow({ library, recent }: BooksRowProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingTop: 12 }}
      style={{ marginHorizontal: -20 }}
    >
      {library.map((entry) => (
        <BookTile key={entry.book.id} entry={entry} width={96} recent={recent} />
      ))}
    </ScrollView>
  );
}

/** Tablet: a grid of 126 pt covers, six per row on wide screens, four otherwise (Tab-Home.dc.html). */
export function BooksGrid({ library, recent }: BooksRowProps) {
  const { wide } = useLayout();
  const perRow = wide ? 6 : 4;
  return (
    <View className="flex-row flex-wrap" style={{ marginTop: 16, rowGap: 20, columnGap: 20 }}>
      {library.slice(0, perRow * 2).map((entry) => (
        <BookTile key={entry.book.id} entry={entry} width={126} recent={recent} />
      ))}
    </View>
  );
}
