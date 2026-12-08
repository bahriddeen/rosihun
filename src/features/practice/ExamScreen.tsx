import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { ReportButton } from '@/features/report/ReportButton';
import { isolate } from '@/lib/bidi';
import { useLayout } from '@/lib/layout';
import { type PracticeSession, remainingMs, usePractice } from '@/stores/practice';

import { LeaveTestSheet, useLeaveGuard } from './LeaveTestSheet';
import { OptionButton } from './OptionButton';
import { formatDuration } from './practice';
import { QuestionMap } from './QuestionMap';
import { RichTextView } from './RichTextView';
import { TopicChip, useSessionTitle } from './sessionParts';
import { useExamClock } from './useExamClock';

const MAP_WIDTH = 300;

/** The countdown with a time limit, else the time spent; read out once a minute, not every second. */
function Clock({ session }: { session: PracticeSession }) {
  const { t } = useTranslation();
  const now = useExamClock();
  const left = remainingMs(session, now);
  const shown = left === null ? now - session.startedAt : Math.ceil(left / 1000) * 1000;
  const urgent = left !== null && left < 60_000;
  const label =
    left === null
      ? t('exam.timeSpent', { minutes: Math.floor((now - session.startedAt) / 60_000) })
      : urgent
        ? t('exam.timeLeftUnderMinute')
        : t('exam.timeLeft', { minutes: Math.ceil(left / 60_000) });
  return (
    <View
      testID="exam-clock"
      accessible
      accessibilityLabel={label}
      className={`flex-row items-center rounded-full ${urgent ? 'bg-wrong-bg' : 'bg-surface2'}`}
      style={{ gap: 6, paddingHorizontal: 12, height: 36 }}
    >
      <Icon name="timer" size={16} tone={urgent ? 'wrongInk' : 'ink2'} />
      <AppText weight="semibold" size={15} className={urgent ? 'text-wrong-ink' : 'text-ink'}>
        {isolate(formatDuration(shown))}
      </AppText>
    </View>
  );
}

function FinishSheet({
  session,
  visible,
  onClose,
}: {
  session: PracticeSession;
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const finish = usePractice((s) => s.finish);
  const unanswered = session.answers.filter((answer) => answer === null).length;
  return (
    <Sheet visible={visible} onClose={onClose} title={t('exam.finishTitle')}>
      <View testID="finish-sheet">
        <AppText size={14} className="text-ink2">
          {unanswered > 0
            ? t('exam.finishUnanswered', { count: unanswered })
            : t('exam.finishAllAnswered')}
        </AppText>
        <View className="mt-4 gap-2.5">
          <Button label={t('exam.finish')} onPress={finish} block />
          <Button label={t('practice.keepGoing')} variant="secondary" onPress={onClose} block />
        </View>
      </View>
    </Sheet>
  );
}

function FlagToggle({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Tap
      label={t('exam.flag')}
      role="checkbox"
      checked={on}
      onPress={onPress}
      className={`flex-row items-center rounded-full border ${on ? 'border-accent bg-surface2' : 'border-line bg-surface'}`}
      style={{ gap: 6, paddingHorizontal: 12, minHeight: 36 }}
    >
      <Icon name="flag" size={15} tone={on ? 'accent' : 'ink2'} />
      <AppText weight="semibold" size={13} className={on ? 'text-accent-ink' : 'text-ink2'}>
        {t('exam.flag')}
      </AppText>
    </Tap>
  );
}

/**
 * An exam (Tab-Question.dc.html; on phones the question map is a bottom sheet, PLAN.md §9.3): no right
 * or wrong until the end, answers can be changed, questions flagged and opened in any order. The clock
 * ends the exam when its time runs out; Finish asks first when questions are unanswered.
 */
export function ExamScreen({ session }: { session: PracticeSession }) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  const { wide } = useLayout();
  const answer = usePractice((s) => s.answer);
  const next = usePractice((s) => s.next);
  const previous = usePractice((s) => s.previous);
  const goTo = usePractice((s) => s.goTo);
  const toggleFlag = usePractice((s) => s.toggleFlag);
  const [finishing, setFinishing] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const guard = useLeaveGuard(true);
  const sessionTitle = useSessionTitle(session);
  const title = session.kind === 'fiqh' ? sessionTitle : t('tests.exam');
  const total = session.questions.length;
  const question = session.questions[session.index];
  if (!question) return null;
  const chosen = session.answers[session.index] ?? null;
  const answeredN = session.answers.filter((a) => a !== null).length;
  const letters = Array.from(t('practice.letters'));
  const answeredOf = t('exam.answeredOf', { fraction: isolate(`${answeredN} / ${total}`) });

  const map = (
    <QuestionMap
      session={session}
      onPick={(index) => {
        goTo(index);
        setMapOpen(false);
      }}
    />
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View
        testID="exam-header"
        className="flex-row items-center border-b border-line pb-2 pt-3"
        // The close icon's own 44 pt brings room at the start; Finish needs the page's 20 pt.
        style={{ gap: 8, paddingStart: 8, paddingEnd: 20 }}
      >
        <IconButton icon="close" label={t('common.close')} onPress={() => router.back()} />
        <View className="flex-1">
          <AppText weight="semibold" size={15} className="text-ink" numberOfLines={1}>
            {title}
          </AppText>
          <AppText size={12} className="text-ink2" numberOfLines={1}>
            {t('exam.subtitle', { topics: session.topicIds.length, questions: total })}
          </AppText>
        </View>
        <Clock session={session} />
        <Button label={t('exam.finish')} onPress={() => setFinishing(true)} />
      </View>

      <View className="flex-1 flex-row">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
        >
          <View style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}>
            <View className="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
              <View className="flex-row items-center" style={{ gap: 8, flexShrink: 1 }}>
                <AppText weight="semibold" size={14} className="text-ink">
                  {t('exam.questionN', { n: session.index + 1 })}
                </AppText>
                <TopicChip topic={question.topic} />
              </View>
              <FlagToggle on={session.flags[session.index] === true} onPress={toggleFlag} />
            </View>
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
                  state={chosen === i ? 'chosen' : 'idle'}
                  mark={null}
                  chosen={chosen === i}
                  disabled={false}
                  naskh={naskh}
                  onPress={() => answer(i)}
                />
              ))}
            </View>
            <View className="mt-4 flex-row items-center" style={{ gap: 8 }}>
              <Icon name="info" size={15} tone="ink2" />
              <AppText size={13} className="flex-1 text-ink2">
                {t('exam.note')}
              </AppText>
            </View>
            <View className="mt-2">
              <ReportButton
                question={question}
                chosen={chosen}
                hideAnswer
                chapterName={session.kind === 'fiqh' ? sessionTitle : null}
              />
            </View>
          </View>
        </ScrollView>
        {wide ? (
          <ScrollView
            testID="exam-map-panel"
            className="border-s border-line bg-surface"
            style={{ width: MAP_WIDTH, flexGrow: 0 }}
            contentContainerStyle={{ padding: 20 }}
          >
            <AppText weight="semibold" size={15} className="text-ink">
              {t('exam.map')}
            </AppText>
            <AppText size={12} className="text-ink2" style={{ marginBottom: 12 }}>
              {answeredOf}
            </AppText>
            {map}
          </ScrollView>
        ) : null}
      </View>

      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View
          className="flex-row"
          style={{ gap: 10, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}
        >
          <Button
            label={t('exam.previous')}
            variant="secondary"
            size="lg"
            disabled={session.index === 0}
            onPress={previous}
          />
          {wide ? null : (
            <View className="flex-1">
              <Button
                label={t('exam.map')}
                variant="secondary"
                size="lg"
                icon="layers"
                onPress={() => setMapOpen(true)}
                block
              />
            </View>
          )}
          <View className={wide ? 'flex-1' : undefined}>
            <Button
              label={t('practice.next')}
              size="lg"
              disabled={session.index + 1 === total}
              onPress={next}
              block={wide}
            />
          </View>
        </View>
      </View>

      <Sheet visible={mapOpen} onClose={() => setMapOpen(false)} title={t('exam.map')}>
        <AppText size={12} className="text-ink2" style={{ marginBottom: 12 }}>
          {answeredOf}
        </AppText>
        {map}
      </Sheet>
      <FinishSheet session={session} visible={finishing} onClose={() => setFinishing(false)} />
      <LeaveTestSheet guard={guard} />
    </SafeAreaView>
  );
}
