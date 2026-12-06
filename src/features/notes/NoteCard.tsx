import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { startsRightToLeft } from '@/lib/bidi';
import { READER_THEMES } from '@/theme/reader';
import { useColors } from '@/theme/useColors';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { lessonNumberLabel } from '../library/library';
import { paywallHref } from '../premium/access';
import { formatWhen } from './formatWhen';
import type { NoteItem } from './notesList';

/** Text that may be Arabic or Latin, in the matching font. */
export function NoteText({ text, size, color }: { text: string; size: number; color: string }) {
  return startsRightToLeft(text) ? (
    <ArabicText font="naskh" size={size + 2} leading={1.7} style={{ color }}>
      {text}
    </ArabicText>
  ) : (
    <AppText size={size} style={{ color }}>
      {text}
    </AppText>
  );
}

/** "1-dars · Bugun, 14:20": where and when, under a card. */
export function useNoteMeta(item: NoteItem, now: number): string {
  const { t } = useTranslation();
  return [
    item.lesson ? lessonNumberLabel(item.lesson, t) : null,
    formatWhen(item.createdAt, now, t),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "Go to text": the reader at the item (a locked book opens the paywall instead). */
export function GoToText({ item, onPress }: { item: NoteItem; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Tap
      role="link"
      testID={`go-to-text-${item.id}`}
      label={t('notes.goToText')}
      onPress={onPress}
      className="justify-center"
      style={{ minHeight: 28 }}
    >
      <AppText weight="semibold" size={13} className="text-primary">
        {t('notes.goToText')}
      </AppText>
    </Tap>
  );
}

function openPaywall(item: NoteItem) {
  router.push(paywallHref({ kind: 'book', id: item.entry.book.id }));
}

/** Spaces and line breaks of the stored context as single spaces. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ');

/**
 * A highlight in the notes list (Notes.dc.html): the quote on its colour with some text around it, the
 * note, where and when, and "Go to text". A highlight whose passage changed in an update says so instead.
 */
export function NoteCard({
  item,
  now,
}: {
  item: Extract<NoteItem, { kind: 'highlight' }>;
  now: number;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const scheme = useResolvedColorScheme();
  const meta = useNoteMeta(item, now);
  const { anchor, note, color, orphaned } = item.highlight;
  const before = oneLine(anchor.prefix).trimStart();
  const after = oneLine(anchor.suffix).trimEnd();
  const arabic = startsRightToLeft(anchor.quote);
  const mark = {
    backgroundColor: READER_THEMES[scheme === 'dark' ? 'dark' : 'light'].highlights[color],
    color: colors.ink,
  };
  // A part of the line (nested text), on its highlight colour.
  const quote = arabic ? (
    <ArabicText font="naskh" size={17} leading={1.8} style={mark}>
      {anchor.quote}
    </ArabicText>
  ) : (
    <AppText size={15} leading={1.6} style={mark}>
      {anchor.quote}
    </AppText>
  );
  const line = (
    <>
      {before ? `…${before}` : ''}
      {quote}
      {after ? `${after}…` : ''}
    </>
  );
  const gone = orphaned || item.chapterId === null;
  const go = () => {
    if (item.entry.locked) openPaywall(item);
    else if (item.chapterId)
      router.push({
        pathname: '/reader/[chapterId]',
        params: { chapterId: item.chapterId, highlight: item.id },
      });
  };
  return (
    <View
      testID={`note-card-${item.id}`}
      className="border border-line bg-surface"
      style={{ borderRadius: 16, padding: 14, gap: 10 }}
    >
      {arabic ? (
        <ArabicText font="naskh" size={17} leading={1.8} style={{ color: colors.ink2 }}>
          {line}
        </ArabicText>
      ) : (
        <AppText size={15} leading={1.6} style={{ color: colors.ink2 }}>
          {line}
        </AppText>
      )}
      {note ? (
        <View
          className="flex-row bg-surface2"
          style={{ borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, gap: 8 }}
        >
          <Icon name="note" size={16} tone="accent" />
          <View className="flex-1">
            <NoteText text={note} size={14} color={colors.ink} />
          </View>
        </View>
      ) : null}
      {gone ? (
        <AppText size={12} style={{ color: colors.ink2 }}>
          {t('notes.orphaned')}
        </AppText>
      ) : null}
      <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
        <AppText size={12} className="flex-1" style={{ color: colors.ink2 }}>
          {meta}
        </AppText>
        {gone ? null : <GoToText item={item} onPress={go} />}
      </View>
    </View>
  );
}
