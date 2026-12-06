import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import type { ReaderColors } from '@/theme/reader';

import { type Lesson, openLessonTest } from '../library/library';
import { ReaderSlider } from './ReaderSlider';

export type ReaderBottomBarProps = {
  previous: string | null;
  next: string | null;
  onOpen: (chapterId: string) => void;
  page: number;
  pages: number;
  progress: number;
  /** Jump to a share of the chapter (0–1), from the slider. */
  onSeek: (progress: number) => void;
  /** The lesson of the chapter; Quduri lessons have a test topic. */
  lesson: Lesson | undefined;
  colors: ReaderColors;
};

/** Previous / next chapter, the chapter slider, "page X / Y", and the lesson's test. */
export function ReaderBottomBar({
  previous,
  next,
  onOpen,
  page,
  pages,
  progress,
  onSeek,
  lesson,
  colors,
}: ReaderBottomBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.bg,
        paddingHorizontal: 12,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom, 12),
      }}
    >
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <IconButton
          icon="back"
          label={t('reader.previous')}
          disabled={!previous}
          onPress={() => previous && onOpen(previous)}
          size={40}
        />
        <View className="flex-1">
          <ReaderSlider
            progress={progress}
            page={page}
            pages={pages}
            onSeek={onSeek}
            colors={colors}
          />
        </View>
        <IconButton
          icon="chevron-end"
          label={t('reader.next')}
          disabled={!next}
          onPress={() => next && onOpen(next)}
          size={40}
        />
      </View>
      <View className="flex-row items-center justify-between" style={{ paddingHorizontal: 12 }}>
        <AppText size={12} style={{ color: colors.ink2 }}>
          {t('reader.page', { page, pages })}
        </AppText>
        {lesson?.topicId ? (
          <Tap label={t('reader.testLesson')} role="link" onPress={() => openLessonTest(lesson)}>
            <AppText weight="semibold" size={12} className="text-primary">
              {t('reader.testLesson')}
            </AppText>
          </Tap>
        ) : null}
      </View>
    </View>
  );
}
