import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { useColors } from '@/theme/useColors';

import { paywallHref } from '../premium/access';
import { GoToText, NoteText, useNoteMeta } from './NoteCard';
import type { NoteItem } from './notesList';

/**
 * A bookmark in the notes list: the start of its paragraph, where and when, and "Go to text", which
 * opens the reader at the paragraph and marks it for a moment.
 */
export function BookmarkRow({
  item,
  now,
}: {
  item: Extract<NoteItem, { kind: 'bookmark' }>;
  now: number;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const meta = useNoteMeta(item, now);
  const { paragraphId, excerpt } = item.bookmark;
  const go = () => {
    if (item.entry.locked) router.push(paywallHref({ kind: 'book', id: item.entry.book.id }));
    else if (item.chapterId)
      router.push({
        pathname: '/reader/[chapterId]',
        params: { chapterId: item.chapterId, paragraph: paragraphId, mark: paragraphId },
      });
  };
  return (
    <View
      testID={`bookmark-row-${item.id}`}
      className="flex-row border border-line bg-surface"
      style={{ borderRadius: 16, padding: 14, gap: 10 }}
    >
      <Icon name="bookmark" size={18} tone="accent" filled />
      <View className="flex-1" style={{ gap: 8 }}>
        <NoteText text={excerpt} size={15} color={colors.ink} />
        {item.chapterId === null ? (
          <AppText size={12} style={{ color: colors.ink2 }}>
            {t('notes.orphaned')}
          </AppText>
        ) : null}
        <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
          <AppText size={12} className="flex-1" style={{ color: colors.ink2 }}>
            {meta}
          </AppText>
          {item.chapterId === null ? null : <GoToText item={item} onPress={go} />}
        </View>
      </View>
    </View>
  );
}
