import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import type { PracticeSession } from '@/stores/practice';

import type { PracticeTopic } from './practice';

/** The header line: the practice mode, or the fiqh chapter's name. */
export function useSessionTitle(session: PracticeSession): string {
  const { t } = useTranslation();
  return session.kind === 'fiqh' && session.chapter
    ? t(`fiqh.chapters.${session.chapter}.name`)
    : t('practice.mode');
}

export function TopicChip({ topic }: { topic: PracticeTopic }) {
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full bg-surface2 px-2.5 py-1">
      {topic.icon ? (
        <AppText size={14}>{topic.icon}</AppText>
      ) : (
        <View className="rounded-full bg-primary" style={{ width: 8, height: 8 }} />
      )}
      <AppText weight="semibold" size={12} className="shrink text-ink2">
        {topic.label}
      </AppText>
    </View>
  );
}
