import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Tap } from '@/components/Pressable';
import { useColors } from '@/theme/useColors';

import { type Lesson, lessonNumberLabel, lessonTitle, openLessonTest } from './library';

export type LessonRowProps = {
  lesson: Lesson;
  /** Quduri: the "0 / N solved" line and the "N questions" chip that opens the test builder on this topic. */
  withTests: boolean;
};

/** One lesson (kitab) of a book (BookDetail.dc.html): number, title, and for Quduri its test topic. */
export function LessonRow({ lesson, withTests }: LessonRowProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const translated = lesson.title?.[language];
  // ArabicText has no colour of its own (the reader sets the theme's): name it, or dark mode shows black.
  const colors = useColors();
  return (
    <View
      testID="lesson-row"
      className="flex-row items-center border-b border-line"
      style={{ gap: 12, paddingVertical: 10 }}
    >
      <Tap
        label={`${lessonNumberLabel(lesson, t)}, ${lessonTitle(lesson, language)}`}
        onPress={() =>
          router.push({
            pathname: '/reader/[chapterId]',
            params: { chapterId: lesson.firstChapterId },
          })
        }
        className="flex-1 flex-row items-center"
        style={{ gap: 12 }}
      >
        <View
          className="items-center justify-center border border-line bg-surface"
          style={{ width: 32, height: 32, borderRadius: 16 }}
        >
          <AppText weight="semibold" size={13} className="text-ink2">
            {lesson.number ?? '—'}
          </AppText>
        </View>
        <View className="flex-1">
          {/* The Arabic title: at the end of the translation's line, or alone for the commentaries (and in Arabic). */}
          {translated ? (
            <View className="flex-row items-center" style={{ gap: 8 }}>
              <AppText weight="medium" size={15} className="flex-1 text-ink">
                {translated}
              </AppText>
              {translated === lesson.arabicTitle ? null : (
                <ArabicText
                  font="naskh"
                  size={14}
                  leading={1.5}
                  numberOfLines={1}
                  style={{ maxWidth: '50%', color: colors.ink2 }}
                >
                  {lesson.arabicTitle}
                </ArabicText>
              )}
            </View>
          ) : (
            <ArabicText font="naskh" size={17} leading={1.6} style={{ color: colors.ink }}>
              {lesson.arabicTitle}
            </ArabicText>
          )}
          {withTests ? (
            <AppText size={12} className="mt-0.5 text-ink2">
              {t('book.solved', { solved: 0, total: lesson.questionCount })}
            </AppText>
          ) : null}
        </View>
      </Tap>
      {withTests && lesson.topicId ? (
        <Tap
          label={t('book.topicTest', { count: lesson.questionCount })}
          onPress={() => openLessonTest(lesson)}
          className="items-center justify-center border border-line"
          style={{ height: 32, paddingHorizontal: 12, borderRadius: 16 }}
        >
          <AppText weight="semibold" size={13} className="text-primary" numberOfLines={1}>
            {t('book.questionsCount', { count: lesson.questionCount })}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}
