import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { useColors } from '@/theme/useColors';

import { type Lesson, lessonNumberLabel, lessonTitle, openLessonTest } from './library';
import type { LessonStatus } from './readingStatus';

export type LessonRowProps = {
  lesson: Lesson;
  /** Quduri: the "0 / N solved" line and the "N questions" chip that opens the test builder on this topic. */
  withTests: boolean;
  /** Read, being read (holds the book's last chapter read), or not started. */
  status: LessonStatus;
  /** Questions of the lesson's topic answered right at least once. */
  solved?: number;
};

const STATUS_KEY = {
  done: 'book.lessonRead',
  current: 'book.lessonReading',
  todo: 'book.lessonNotStarted',
} as const;

/** The lesson's number in a dot (BookDetail.dc.html): filled with a check when read, ringed when current. */
function LessonDot({ number, status }: { number: number | null; status: LessonStatus }) {
  const colors = useColors();
  if (status === 'done') {
    return (
      <View
        testID="lesson-dot-done"
        className="items-center justify-center bg-primary"
        style={{ width: 32, height: 32, borderRadius: 16 }}
      >
        <Icon name="check" size={16} tone="onPrimary" />
      </View>
    );
  }
  const current = status === 'current';
  return (
    <View
      testID={`lesson-dot-${status}`}
      className="items-center justify-center bg-surface"
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: current ? 1.5 : 1,
        borderColor: current ? colors.primary : colors.lineStrong,
      }}
    >
      <AppText weight="semibold" size={13} className={current ? 'text-primary' : 'text-ink2'}>
        {number ?? '—'}
      </AppText>
    </View>
  );
}

/** One lesson (kitab) of a book (BookDetail.dc.html): number, title, and for Quduri its test topic. */
export function LessonRow({ lesson, withTests, status, solved = 0 }: LessonRowProps) {
  const { t } = useTranslation();
  const statusLabel = t(STATUS_KEY[status]);
  const solvedText = t('book.solved', {
    solved: Math.min(solved, lesson.questionCount),
    total: lesson.questionCount,
  });
  // As the design: the state, then for Quduri the questions solved (a lesson neither started nor
  // practised has no count yet).
  const meta =
    withTests && (status !== 'todo' || solved > 0) ? `${statusLabel} · ${solvedText}` : statusLabel;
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
        label={`${lessonNumberLabel(lesson, t)}, ${lessonTitle(lesson, language)}, ${statusLabel}`}
        onPress={() =>
          router.push({
            pathname: '/reader/[chapterId]',
            params: { chapterId: lesson.firstChapterId },
          })
        }
        className="flex-1 flex-row items-center"
        style={{ gap: 12 }}
      >
        <LessonDot number={lesson.number} status={status} />
        <View className="flex-1">
          {/* The Arabic title: at the end of the translation's line, or alone for the commentaries (and in Arabic). */}
          {translated ? (
            <View className="flex-row items-center" style={{ gap: 8 }}>
              <AppText
                weight={status === 'current' ? 'semibold' : 'medium'}
                size={15}
                className="flex-1 text-ink"
              >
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
          <AppText size={12} className="mt-0.5 text-ink2">
            {meta}
          </AppText>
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
