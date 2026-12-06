import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { Cover } from '@/components/Cover';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import { EMPTY_SUMMARY, type ReadingSummary } from '@/db/progress';

import { usePremium } from '../premium/usePremium';
import type { LibraryBook } from './library';
import { bookReading } from './readingStatus';
import { useReadingSummary } from './useReadingSummary';

type Variant = 'phone' | 'tablet';

function BookRow({
  entry,
  summary,
  variant,
  selected,
  onOpen,
}: {
  entry: LibraryBook;
  summary: ReadingSummary;
  variant: Variant;
  selected: boolean;
  onOpen: (entry: LibraryBook) => void;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const where = bookReading(entry, summary);
  const percent = where ? Math.round(where.progress * 100) : 0;
  const title = entry.book.titles[language];
  const status = entry.locked
    ? t('library.unlocksWithPremium')
    : where
      ? t('home.percentRead', { percent })
      : t('library.notStarted');
  const tablet = variant === 'tablet';
  return (
    <Tap
      label={t('library.rowLabel', { title, status })}
      selected={tablet ? selected : undefined}
      onPress={() => onOpen(entry)}
      className={
        tablet
          ? selected
            ? 'flex-row items-center border-primary bg-surface'
            : 'flex-row items-center border-transparent'
          : 'flex-row items-center border-b border-line'
      }
      style={
        tablet
          ? { gap: 14, padding: 10, borderRadius: 16, borderWidth: 1.5 }
          : { gap: 14, paddingVertical: 10 }
      }
    >
      <Cover bookId={entry.book.id} width={tablet ? 52 : 50} locked={entry.locked} />
      <View className="flex-1">
        <AppText weight="semibold" size={16} className="text-ink" numberOfLines={2}>
          {title}
        </AppText>
        <AppText size={13} className="mt-0.5 text-ink2" numberOfLines={1}>
          {`${t('book.lessonsCount', { count: entry.lessons.length })} · ${entry.book.authors[language]}`}
        </AppText>
        {entry.locked ? (
          <View className="mt-2 flex-row">
            <Chip
              label={tablet ? t('tags.premium') : t('library.unlocksWithPremium')}
              tone="accent"
              icon="lock"
            />
          </View>
        ) : where ? (
          <View className="mt-2 flex-row items-center" style={{ gap: 8 }}>
            <View className="flex-1">
              <ProgressBar value={where.progress} label={t('library.percent', { percent })} />
            </View>
            <AppText size={12} className="text-ink2" style={{ minWidth: 30, textAlign: 'right' }}>
              {t('library.percent', { percent })}
            </AppText>
          </View>
        ) : (
          <View className="mt-1.5 flex-row">
            <Chip label={t('library.notStarted')} tone="primary" />
          </View>
        )}
      </View>
      {tablet ? null : <Icon name="chevron-end" size={18} tone="ink2" />}
    </Tap>
  );
}

export type BookListProps = {
  library: readonly LibraryBook[];
  variant: Variant;
  /** Tablet: the book shown in the detail pane. */
  selectedId?: string;
  onOpen: (entry: LibraryBook) => void;
};

/** The books in two groups, free and Premium (Library.dc.html, Tab-Library.dc.html). */
export function BookList({ library, variant, selectedId, onOpen }: BookListProps) {
  const { t } = useTranslation();
  const premium = usePremium();
  const reading = useReadingSummary();
  // While the reading summary is read (a moment), the books show as not started.
  const summary = reading.status === 'ready' ? reading.data : EMPTY_SUMMARY;
  const free = library.filter((b) => b.tier === 'free');
  const paid = library.filter((b) => b.tier === 'premium');
  const row = (entry: LibraryBook) => (
    <BookRow
      key={entry.book.id}
      entry={entry}
      summary={summary}
      variant={variant}
      selected={entry.book.id === selectedId}
      onOpen={onOpen}
    />
  );
  return (
    <View>
      <View testID="library-free" style={{ gap: variant === 'tablet' ? 4 : 0 }}>
        <AppText weight="semibold" size={12} className="text-ink2" style={{ marginTop: 18 }}>
          {t('library.free')}
        </AppText>
        {free.map(row)}
      </View>
      {paid.length > 0 ? (
        <View testID="library-premium" style={{ gap: variant === 'tablet' ? 4 : 0 }}>
          <View className="flex-row items-center justify-between" style={{ marginTop: 18 }}>
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Icon name="crown" size={15} tone="accentInk" />
              <AppText weight="semibold" size={12} className="text-accent-ink">
                {t('library.premium')}
              </AppText>
            </View>
            {premium ? null : (
              <Tap
                label={t('library.unlockAll')}
                role="link"
                onPress={() => router.push('/paywall')}
              >
                <AppText weight="semibold" size={13} className="text-accent-ink">
                  {t('library.unlockAll')}
                </AppText>
              </Tap>
            )}
          </View>
          {paid.map(row)}
        </View>
      ) : null}
    </View>
  );
}
