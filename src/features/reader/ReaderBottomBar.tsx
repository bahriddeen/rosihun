import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import type { ReaderColors } from '@/theme/reader';

export type ReaderBottomBarProps = {
  previous: string | null;
  next: string | null;
  onOpen: (chapterId: string) => void;
  page: number;
  pages: number;
  progress: number;
  /** Quduri: the test topic of this lesson. */
  topicId: string | null;
  colors: ReaderColors;
};

/** Previous / next chapter, how far through the chapter, "page X / Y", and the lesson's test. */
export function ReaderBottomBar({
  previous,
  next,
  onOpen,
  page,
  pages,
  progress,
  topicId,
  colors,
}: ReaderBottomBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const percent = Math.round(progress * 100);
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
          <ProgressBar value={progress} label={t('reader.progress', { percent })} />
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
        {topicId ? (
          <Tap
            label={t('reader.testLesson')}
            role="link"
            onPress={() => router.push({ pathname: '/tests', params: { topic: topicId } })}
          >
            <AppText weight="semibold" size={12} className="text-primary">
              {t('reader.testLesson')}
            </AppText>
          </Tap>
        ) : null}
      </View>
    </View>
  );
}
