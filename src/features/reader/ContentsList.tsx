import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View, type ViewStyle } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import type { ChapterRef } from '@/content/schema/book';
import { isLayoutRTL } from '@/lib/direction';
import { useColors } from '@/theme/useColors';

import { type Lesson, lessonNumberLabel, lessonTitle, type LibraryBook } from '../library/library';
import { READ_THRESHOLD } from '../library/readingStatus';
import { useReadingSummary } from '../library/useReadingSummary';

/** A section heading of the open chapter (its `h2` and `h3` paragraphs). */
export type Heading = { id: string; level: 2 | 3; text: string };

export type ContentsListProps = {
  entry: LibraryBook;
  currentId: string;
  /** The open chapter's section headings, in reading order. */
  headings: readonly Heading[];
  onSelect: (chapterId: string) => void;
  /** A heading of the open chapter: the page scrolls to it. */
  onHeading: (paragraphId: string) => void;
  contentContainerStyle?: ViewStyle;
};

type ChapterMark = 'done' | 'current' | 'todo';

type Row =
  | { type: 'chapter'; chapter: ChapterRef; lesson: Lesson | undefined }
  | { type: 'heading'; heading: Heading };

/** The chapter's lesson number in a dot (as the book page's lessons): a check when read, ringed when open. */
function ChapterDot({
  id,
  number,
  mark,
}: {
  id: string;
  number: number | null | undefined;
  mark: ChapterMark;
}) {
  const colors = useColors();
  if (mark === 'done') {
    return (
      <View
        testID={`contents-dot-done-${id}`}
        className="items-center justify-center bg-primary"
        style={{ width: 30, height: 30, borderRadius: 15 }}
      >
        <Icon name="check" size={15} tone="onPrimary" />
      </View>
    );
  }
  const current = mark === 'current';
  return (
    <View
      testID={`contents-dot-${mark}-${id}`}
      className="items-center justify-center bg-surface"
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: current ? 1.5 : 1,
        borderColor: current ? colors.primary : colors.lineStrong,
      }}
    >
      <AppText weight="semibold" size={12} className={current ? 'text-primary' : 'text-ink2'}>
        {number ?? '—'}
      </AppText>
    </View>
  );
}

/**
 * Headings are Arabic, so they line up on the right whatever the app's language: the indent that shows
 * them under their chapter goes on the right too (the end side in Uzbek and Turkish, the start in Arabic).
 */
function headingIndent(level: 2 | 3): { paddingStart: number; paddingEnd: number } {
  const indent = level === 2 ? 24 : 44;
  // The other side keeps clear of the chapters' number column.
  return isLayoutRTL()
    ? { paddingStart: indent, paddingEnd: 50 }
    : { paddingStart: 50, paddingEnd: indent };
}

/**
 * The book's chapters (a long kitab's parts under its title) with read and open marks; the open chapter
 * lists its section headings under it. A list that draws only the rows on screen: Quduri has 56
 * chapters and a chapter up to 82 headings. It is its container's only scroller.
 */
export function ContentsList({
  entry,
  currentId,
  headings,
  onSelect,
  onHeading,
  contentContainerStyle,
}: ContentsListProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const summary = useReadingSummary();
  const progress = summary.status === 'ready' ? summary.data.progress : null;

  const rows = useMemo(() => {
    const lessonByKitab = new Map(entry.lessons.map((lesson) => [lesson.kitabId, lesson]));
    const list: Row[] = [];
    for (const chapter of entry.book.chapters) {
      list.push({ type: 'chapter', chapter, lesson: lessonByKitab.get(chapter.kitabId) });
      if (chapter.id === currentId)
        for (const heading of headings) list.push({ type: 'heading', heading });
    }
    return list;
  }, [entry, currentId, headings]);

  const renderRow = useCallback(
    ({ item }: { item: Row }) => {
      if (item.type === 'heading') {
        const { heading } = item;
        return (
          <Tap
            testID={`contents-heading-${heading.id}`}
            label={heading.text}
            onPress={() => onHeading(heading.id)}
            className="justify-center border-b border-line"
            style={{
              minHeight: 40,
              paddingVertical: 6,
              ...headingIndent(heading.level),
            }}
          >
            <ArabicText
              font="naskh"
              size={heading.level === 2 ? 15 : 14}
              leading={1.6}
              className={heading.level === 2 ? 'text-ink' : 'text-ink2'}
            >
              {heading.text}
            </ArabicText>
          </Tap>
        );
      }
      const { chapter, lesson } = item;
      const selected = chapter.id === currentId;
      const read = (progress?.get(chapter.id) ?? 0) >= READ_THRESHOLD;
      const mark: ChapterMark = selected ? 'current' : read ? 'done' : 'todo';
      const part =
        chapter.partCount > 1
          ? t('reader.part', { part: chapter.part, count: chapter.partCount })
          : null;
      const name = lesson
        ? `${lessonNumberLabel(lesson, t)}, ${lessonTitle(lesson, language)}`
        : chapter.title;
      const label = [name, part, mark === 'done' ? t('book.lessonRead') : null]
        .filter(Boolean)
        .join(', ');
      return (
        <Tap
          testID={`contents-chapter-${chapter.id}`}
          label={label}
          selected={selected}
          onPress={() => onSelect(chapter.id)}
          className={`flex-row items-center border-b border-line ${selected ? 'bg-primary-tint' : ''}`}
          style={{
            gap: 12,
            paddingVertical: 8,
            paddingHorizontal: 8,
            borderRadius: selected ? 10 : 0,
          }}
        >
          <ChapterDot id={chapter.id} number={lesson?.number} mark={mark} />
          <View className="flex-1">
            <ArabicText font="naskh" size={16} leading={1.6} className="text-ink">
              {chapter.part > 1 && chapter.subtitle ? chapter.subtitle : chapter.title}
            </ArabicText>
            {part ? (
              <AppText size={12} className="text-ink2">
                {part}
              </AppText>
            ) : null}
          </View>
        </Tap>
      );
    },
    [currentId, progress, t, language, onSelect, onHeading],
  );

  // Opens at the open chapter: the list may not have drawn that far yet, so a failed jump first
  // scrolls to an estimate (which draws the rows there) and tries again.
  const list = useRef<FlatList<Row>>(null);
  const jumped = useRef(false);
  const currentIndex = rows.findIndex(
    (row) => row.type === 'chapter' && row.chapter.id === currentId,
  );
  const jumpToCurrent = () => {
    if (jumped.current || currentIndex <= 0) return;
    jumped.current = true;
    list.current?.scrollToIndex({ index: currentIndex, animated: false });
  };
  const retryFrame = useRef<number | null>(null);
  const retryJump = (info: { index: number; averageItemLength: number }) => {
    list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
    if (retryFrame.current !== null) cancelAnimationFrame(retryFrame.current);
    retryFrame.current = requestAnimationFrame(() => {
      retryFrame.current = null;
      list.current?.scrollToIndex({ index: info.index, animated: false });
    });
  };
  // A retry still waiting when the list closes is dropped.
  useEffect(
    () => () => {
      if (retryFrame.current !== null) cancelAnimationFrame(retryFrame.current);
    },
    [],
  );

  return (
    <FlatList
      ref={list}
      testID="contents-list"
      data={rows}
      onLayout={jumpToCurrent}
      onScrollToIndexFailed={retryJump}
      keyExtractor={(row) => (row.type === 'chapter' ? row.chapter.id : `h:${row.heading.id}`)}
      renderItem={renderRow}
      contentContainerStyle={contentContainerStyle}
    />
  );
}
