import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import type { ChapterRef } from '@/content/schema/book';
import type { ReaderColors } from '@/theme/reader';

import { type Lesson, lessonNumberLabel, lessonTitle, type LibraryBook } from '../library/library';

export type ReaderHeaderProps = {
  entry: LibraryBook;
  chapter: ChapterRef;
  lesson: Lesson | undefined;
  colors: ReaderColors;
  tablet: boolean;
  onDisplay: () => void;
  onContents: () => void;
  /** A bookmark lies on the paragraphs on screen. */
  bookmarked: boolean;
  /** Null while there is nothing on screen to bookmark. */
  onBookmark: (() => void) | null;
  /** Tablet: the side panel is showing. */
  panelOpen?: boolean;
  onTogglePanel?: () => void;
};

/**
 * The reader's top bar (Reader.dc.html, Tab-Reader.dc.html): back, where you are, display, bookmark,
 * and the panel of notes, bookmarks and contents (a sheet on phones, beside the text on tablets).
 */
export function ReaderHeader({
  entry,
  chapter,
  lesson,
  colors,
  tablet,
  onDisplay,
  onContents,
  bookmarked,
  onBookmark,
  panelOpen = false,
  onTogglePanel,
}: ReaderHeaderProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const where = [
    lesson ? lessonNumberLabel(lesson, t) : null,
    lesson ? lessonTitle(lesson, language) : chapter.title,
    chapter.partCount > 1
      ? t('reader.part', { part: chapter.part, count: chapter.partCount })
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const display = (
    <Tap
      label={t('reader.display')}
      onPress={onDisplay}
      className="items-center justify-center"
      style={{ width: 40, height: 44 }}
    >
      <AppText weight="semibold" size={17} className="text-ink">
        {/* eslint-disable-next-line rosihun/no-hardcoded-ui-text -- the text-display icon (a letter sample); the button's label says what it does */}
        {language === 'ar' ? 'أ' : 'Aa'}
      </AppText>
    </Tap>
  );
  // Filled in the accent colour when the text on screen is bookmarked (Reader.dc.html).
  const bookmark = (
    <Tap
      label={bookmarked ? t('reader.bookmarkRemove') : t('reader.bookmarkAdd')}
      selected={bookmarked}
      disabled={!onBookmark}
      onPress={() => onBookmark?.()}
      className="items-center justify-center"
      style={{ width: tablet ? 44 : 40, height: 44, opacity: onBookmark ? 1 : 0.5 }}
    >
      <Icon name="bookmark" size={22} tone={bookmarked ? 'accent' : 'ink'} filled={bookmarked} />
    </Tap>
  );
  return (
    <View
      testID="reader-header"
      className="flex-row items-center"
      style={{
        minHeight: tablet ? 64 : 52,
        paddingHorizontal: tablet ? 16 : 6,
        gap: tablet ? 8 : 0,
        borderBottomWidth: tablet ? 1 : 0,
        borderColor: colors.line,
      }}
    >
      <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
      {tablet ? <IconButton icon="list" label={t('reader.contents')} onPress={onContents} /> : null}
      <View className="flex-1 items-center" style={{ paddingHorizontal: 4 }}>
        <AppText size={12} numberOfLines={1} style={{ color: colors.ink2 }}>
          {entry.book.titles[language]}
        </AppText>
        <AppText
          weight="semibold"
          size={tablet ? 15 : 14}
          numberOfLines={1}
          style={{ color: colors.ink }}
        >
          {where}
        </AppText>
      </View>
      <IconButton
        icon="search"
        label={t('search.search')}
        size={tablet ? 44 : 40}
        onPress={() => router.push({ pathname: '/search', params: { book: entry.book.id } })}
      />
      {display}
      {bookmark}
      {tablet ? (
        <Tap
          label={t('reader.panel')}
          selected={panelOpen}
          onPress={() => onTogglePanel?.()}
          className={`flex-row items-center ${panelOpen ? 'bg-primary-tint' : ''}`}
          style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, gap: 6 }}
        >
          <Icon name="note" size={18} tone={panelOpen ? 'primary' : 'ink'} />
          <AppText weight="semibold" size={14} className={panelOpen ? 'text-primary' : 'text-ink'}>
            {t('reader.notes')}
          </AppText>
        </Tap>
      ) : (
        // Phone: the list opens notes, bookmarks and contents in one sheet.
        <IconButton icon="list" label={t('reader.contents')} size={40} onPress={onContents} />
      )}
    </View>
  );
}
