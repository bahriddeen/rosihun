import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { MAX_CONTENT_WIDTH, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import { isolate } from '@/lib/bidi';
import { type PracticeSession, usePractice } from '@/stores/practice';

import { ReportButton } from '@/features/report/ReportButton';

import { ExamScreen } from './ExamScreen';
import { ExplanationCard } from './ExplanationCard';
import { LeaveTestSheet, useLeaveGuard } from './LeaveTestSheet';
import { OptionButton, type OptionState } from './OptionButton';
import { RichTextView } from './RichTextView';
import { TopicChip, useSessionTitle } from './sessionParts';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function EndSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const finish = usePractice((s) => s.finish);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('practice.endTitle')}>
      <AppText size={14} className="text-ink2">
        {t('practice.endBody')}
      </AppText>
      <View className="mt-4 gap-2.5">
        <Button label={t('practice.endConfirm')} onPress={finish} block />
        <Button label={t('practice.keepGoing')} variant="secondary" onPress={onClose} block />
      </View>
    </Sheet>
  );
}

function Practice({ session }: { session: PracticeSession }) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  const choose = usePractice((s) => s.choose);
  const skip = usePractice((s) => s.skip);
  const next = usePractice((s) => s.next);
  const [ending, setEnding] = useState(false);
  const guard = useLeaveGuard(true);
  const title = useSessionTitle(session);
  const total = session.questions.length;
  const question = session.questions[session.index];
  if (!question) return null;
  const chosen = session.answers[session.index] ?? null;
  const answered = chosen !== null;
  const last = session.index + 1 === total;
  const letters = Array.from(t('practice.letters'));
  const stateOf = (i: number): OptionState =>
    !answered ? 'idle' : i === question.answer ? 'correct' : i === chosen ? 'wrong' : 'idle';
  const markOf = (i: number) =>
    !answered
      ? null
      : i === question.answer
        ? t('practice.correctAnswer')
        : i === chosen
          ? t('practice.yourAnswer')
          : null;

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View style={COLUMN} className="flex-row items-center gap-1.5 px-2 pt-3">
        <IconButton icon="close" label={t('practice.end')} onPress={() => setEnding(true)} />
        <View className="flex-1 pe-4">
          <View className="flex-row justify-between gap-2">
            <AppText size={12} className="shrink text-ink2" numberOfLines={1}>
              {title}
            </AppText>
            <AppText weight="semibold" size={12} className="text-ink">
              {isolate(`${session.index + 1} / ${total}`)}
            </AppText>
          </View>
          <View className="mt-1.5">
            <ProgressBar
              value={(session.index + 1) / total}
              height={6}
              label={t('practice.progressLabel', { current: session.index + 1, total })}
            />
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
      >
        <View style={COLUMN}>
          <TopicChip topic={question.topic} />
          <View className="mt-3.5">
            <RichTextView text={question.text} size={19} weight="semibold" naskh={naskh} />
          </View>
          <View className="mt-4 gap-2.5">
            {question.options.map((text, i) => (
              <OptionButton
                key={i}
                testID={`option-${i}`}
                letter={letters[i] ?? String(i + 1)}
                text={text}
                state={stateOf(i)}
                mark={markOf(i)}
                chosen={chosen === i}
                disabled={answered}
                naskh={naskh}
                onPress={() => choose(i)}
              />
            ))}
          </View>
          {answered ? <ExplanationCard question={question} chosen={chosen} naskh={naskh} /> : null}
          <View className="mt-3">
            <ReportButton
              question={question}
              chosen={chosen}
              hideAnswer={false}
              chapterName={session.kind === 'fiqh' ? title : null}
            />
          </View>
        </View>
      </ScrollView>

      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View style={COLUMN} className="flex-row gap-2.5">
          <Button
            label={t('practice.skip')}
            variant="secondary"
            size="lg"
            disabled={answered}
            onPress={skip}
          />
          <View className="flex-1">
            <Button
              label={last ? t('practice.finish') : t('practice.next')}
              size="lg"
              disabled={!answered}
              onPress={next}
              block
            />
          </View>
        </View>
      </View>
      <EndSheet visible={ending} onClose={() => setEnding(false)} />
      <LeaveTestSheet guard={guard} />
    </SafeAreaView>
  );
}

/**
 * The test in progress. Practice (Question.dc.html, Q-Savol.dc.html): one question at a time; choosing
 * shows right and wrong at once, with the explanation and the book passage. An exam: ExamScreen.
 * Finishing (or ending early) opens the result; Back asks before throwing the test away.
 */
export function PracticeScreen() {
  const { t } = useTranslation();
  const session = usePractice((s) => s.session);
  if (session && session.finishedAt !== null) return <Redirect href="/practice/result" />;
  if (!session || session.questions.length === 0) {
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
  return session.mode === 'exam' ? (
    <ExamScreen session={session} />
  ) : (
    <Practice session={session} />
  );
}
