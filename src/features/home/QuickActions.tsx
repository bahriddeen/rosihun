import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import { useFlashcardPlan } from '@/features/flashcards/useFlashcardPlan';
import type { ColorToken } from '@/theme/tokens';

import { useMistakes } from './useMistakes';

function ActionBody({
  icon,
  box,
  fg,
  title,
  sub,
}: {
  icon: IconName;
  box: string;
  fg: ColorToken;
  title: string;
  sub: React.ReactNode;
}) {
  return (
    <View className="flex-row items-center" style={{ gap: 14 }}>
      <View
        className={`items-center justify-center ${box}`}
        style={{ width: 48, height: 48, borderRadius: 14 }}
      >
        <Icon name={icon} size={24} tone={fg} />
      </View>
      <View className="flex-1" style={{ gap: 2 }}>
        <AppText
          weight="semibold"
          size={16}
          className={fg === 'primary' ? 'text-primary' : 'text-ink'}
        >
          {title}
        </AppText>
        {typeof sub === 'string' ? (
          <AppText size={13} className="text-ink2">
            {sub}
          </AppText>
        ) : (
          sub
        )}
      </View>
    </View>
  );
}

/** Tablet: topic test, mistakes, flashcards with today's count (Tab-Home.dc.html). */
export function QuickActions() {
  const { t } = useTranslation();
  const mistakes = useMistakes();
  const mistakesSub =
    mistakes.count > 0 ? t('home.mistakesReview', { count: mistakes.count }) : t('home.noMistakes');
  const flashcards = useFlashcardPlan();
  const due = flashcards.status === 'ready' ? flashcards.data.plan.queue.length : 0;
  const flashcardsSub = due > 0 ? t('home.flashcardsDue', { count: due }) : t('home.flashcardsSub');
  const cardStyle = { flex: 1, paddingVertical: 22, paddingHorizontal: 20 };
  return (
    <View className="flex-row" style={{ gap: 20 }}>
      <Card
        tone="tint"
        onPress={() => router.push('/tests')}
        label={`${t('home.topicTest')}, ${t('home.topicTestStart')}`}
        style={cardStyle}
      >
        <ActionBody
          icon="tests"
          box="bg-surface"
          fg="primary"
          title={t('home.topicTest')}
          sub={t('home.topicTestStart')}
        />
      </Card>
      <Card
        onPress={mistakes.count > 0 ? mistakes.start : undefined}
        label={mistakes.count > 0 ? `${t('home.mistakes')}, ${mistakesSub}` : undefined}
        style={cardStyle}
      >
        <ActionBody
          icon="refresh"
          box="bg-wrong-bg"
          fg="wrongInk"
          title={t('home.mistakes')}
          sub={mistakesSub}
        />
      </Card>
      <Card
        onPress={() => router.push(due > 0 ? '/flashcards' : '/resources')}
        label={`${t('home.flashcards')}, ${flashcardsSub}`}
        style={cardStyle}
      >
        <ActionBody
          icon="cards"
          box="bg-surface2"
          fg="accentInk"
          title={t('home.flashcards')}
          sub={flashcardsSub}
        />
      </Card>
    </View>
  );
}
