import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { MAX_CONTENT_WIDTH, Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { ReportButton } from '@/features/report/ReportButton';
import { usePractice } from '@/stores/practice';

import { ExplanationCard } from './ExplanationCard';
import { OptionButton, type OptionState } from './OptionButton';
import type { PracticeQuestion } from './practice';
import { RichTextView } from './RichTextView';
import { TopicChip } from './sessionParts';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function AnswerCard({
  question,
  chosen,
  number,
}: {
  question: PracticeQuestion;
  chosen: number | null;
  number: number;
}) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  const letters = Array.from(t('practice.letters'));
  const stateOf = (i: number): OptionState => {
    if (i === question.answer) return chosen === null ? 'missed' : 'correct';
    return i === chosen ? 'wrong' : 'idle';
  };
  const markOf = (state: OptionState) =>
    state === 'correct'
      ? t('practice.correctAnswer')
      : state === 'missed'
        ? t('answers.missed')
        : state === 'wrong'
          ? t('practice.yourAnswer')
          : null;
  return (
    <View style={COLUMN} className="rounded-2xl border border-line bg-surface p-3.5">
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <AppText weight="semibold" size={14} className="text-ink">
          {t('exam.questionN', { n: number })}
        </AppText>
        <TopicChip topic={question.topic} />
      </View>
      <View className="mt-2.5">
        <RichTextView text={question.text} size={17} weight="semibold" naskh={naskh} />
      </View>
      <View className="mt-3 gap-2">
        {question.options.map((text, i) => {
          const state = stateOf(i);
          return (
            <OptionButton
              key={i}
              testID={`${question.id}-option-${i}-${state}`}
              letter={letters[i] ?? String(i + 1)}
              text={text}
              state={state}
              mark={markOf(state)}
              chosen={chosen === i}
              disabled
              naskh={naskh}
              onPress={() => undefined}
            />
          );
        })}
      </View>
      <ExplanationCard question={question} chosen={chosen ?? -1} naskh={naskh} />
      <View className="mt-2">
        <ReportButton question={question} chosen={chosen} hideAnswer={false} />
      </View>
    </View>
  );
}

/** Every question of the finished test with its answers marked (after an exam). */
export function AnswersScreen() {
  const { t } = useTranslation();
  const session = usePractice((s) => s.session);
  if (!session || session.finishedAt === null) {
    return (
      <Screen>
        <StateView
          kind="empty"
          title={t('practice.emptyTitle')}
          body={t('practice.emptyBody')}
          action={{ label: t('practice.toTests'), onPress: () => router.dismissTo('/tests') }}
        />
      </Screen>
    );
  }
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View style={COLUMN} className="flex-row items-center px-2 pt-3">
        <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
        <AppText
          accessibilityRole="header"
          weight="semibold"
          size={16}
          className="flex-1 text-center text-ink"
        >
          {t('answers.title')}
        </AppText>
        <View style={{ width: 44 }} />
      </View>
      <FlatList
        data={session.questions}
        keyExtractor={(question) => question.id}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        renderItem={({ item, index }) => (
          <AnswerCard question={item} chosen={session.answers[index] ?? null} number={index + 1} />
        )}
      />
    </SafeAreaView>
  );
}
