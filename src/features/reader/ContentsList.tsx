import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Tap } from '@/components/Pressable';

import { lessonNumberLabel, lessonTitle, type LibraryBook } from '../library/library';

export type ContentsListProps = {
  entry: LibraryBook;
  currentId: string;
  onSelect: (chapterId: string) => void;
};

/** The chapters of a book, a long kitab's parts under its title; the open chapter is marked. */
export function ContentsList({ entry, currentId, onSelect }: ContentsListProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const lessonByKitab = new Map(entry.lessons.map((lesson) => [lesson.kitabId, lesson]));
  return (
    <View>
      {entry.book.chapters.map((chapter) => {
        const lesson = lessonByKitab.get(chapter.kitabId);
        const selected = chapter.id === currentId;
        const part =
          chapter.partCount > 1
            ? t('reader.part', { part: chapter.part, count: chapter.partCount })
            : null;
        const name = lesson
          ? `${lessonNumberLabel(lesson, t)}, ${lessonTitle(lesson, language)}`
          : chapter.title;
        return (
          <Tap
            key={chapter.id}
            label={part ? `${name}, ${part}` : name}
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
            <View
              className={`items-center justify-center ${selected ? 'bg-primary' : 'border border-line bg-surface'}`}
              style={{ width: 30, height: 30, borderRadius: 15 }}
            >
              <AppText
                weight="semibold"
                size={12}
                className={selected ? 'text-on-primary' : 'text-ink2'}
              >
                {lesson?.number ?? '—'}
              </AppText>
            </View>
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
      })}
    </View>
  );
}
