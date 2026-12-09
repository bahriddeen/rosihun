import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { MAX_CONTENT_WIDTH, Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { listChapters } from '@/content/queries';
import { useContentQuery } from '@/content/useContentQuery';
import { previousAttempt } from '@/db/attempts';
import { useUserQuery } from '@/db/userQuery';
import { isolate } from '@/lib/bidi';
import { type PracticeSession, usePractice } from '@/stores/practice';

import { AnswersList } from './AnswersList';
import { formatDuration, type PracticeScore, scorePractice, type TopicScore } from './practice';
import { attemptScope, type SaveState, useSaveAttempt } from './useSaveAttempt';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

type Session = PracticeSession & { finishedAt: number };

/** Where the test was built: Tests for Quduri, the chapter page for a fiqh chapter. */
function builderHref(session: Session) {
  return session.kind === 'fiqh' && session.chapter
    ? ({ pathname: '/fiqh/[chapter]', params: { chapter: session.chapter } } as const)
    : '/tests';
}

function message(percent: number) {
  if (percent >= 80) return 'result.great' as const;
  if (percent >= 50) return 'result.good' as const;
  return 'result.keepGoing' as const;
}

function Legend({ count, label, color }: { count: number; label: string; color: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`rounded-full ${color}`} style={{ width: 8, height: 8 }} />
      <AppText weight="semibold" size={13} className="text-ink">
        {count}
      </AppText>
      <AppText size={13} className="text-ink2">
        {label}
      </AppText>
    </View>
  );
}

/** "+10%", "−5%" or "0%": the change since the previous attempt of the same kind. */
function signed(diff: number): string {
  return diff > 0 ? `+${diff}%` : diff < 0 ? `−${Math.abs(diff)}%` : '0%';
}

function ScoreCard({
  score,
  session,
  previous,
  save,
  onRetrySave,
}: {
  score: PracticeScore;
  session: Session;
  /** The previous attempt's percent, or null for the first attempt. */
  previous: number | null;
  save: SaveState;
  onRetrySave: () => void;
}) {
  const { t } = useTranslation();
  const time = formatDuration(session.finishedAt - session.startedAt);
  const parts = [
    { count: score.correct, color: 'bg-primary' },
    { count: score.wrong, color: 'bg-wrong-line' },
    { count: score.skipped, color: 'bg-line-strong' },
  ].filter((part) => part.count > 0);
  return (
    <View className="rounded-[20px] border border-line bg-surface p-4">
      <View className="flex-row items-center gap-4">
        <ProgressRing
          value={score.percent / 100}
          size={96}
          stroke={9}
          label={t('result.percentLabel', { percent: score.percent })}
        >
          <AppText weight="semibold" size={24} className="text-ink">
            {t('result.percent', { percent: score.percent })}
          </AppText>
        </ProgressRing>
        <View className="flex-1">
          <AppText weight="semibold" size={20} leading={1.2} className="text-ink">
            {t(message(score.percent))}
          </AppText>
          <AppText size={13} leading={1.4} className="mt-1 text-ink2">
            {t('result.summary', { total: score.total, correct: score.correct })}
          </AppText>
          {previous !== null ? (
            <AppText
              weight="semibold"
              size={13}
              className={`mt-1 ${score.percent >= previous ? 'text-correct-ink' : 'text-wrong-ink'}`}
            >
              {t('result.vsPrevious', { diff: isolate(signed(score.percent - previous)) })}
            </AppText>
          ) : null}
          {save === 'failed' ? (
            <View className="mt-1 flex-row flex-wrap items-center gap-x-2">
              <AppText size={12} className="text-wrong-ink">
                {t('result.notSaved')}
              </AppText>
              <Tap label={t('common.retry')} onPress={onRetrySave}>
                <AppText weight="semibold" size={12} className="text-accent">
                  {t('common.retry')}
                </AppText>
              </Tap>
            </View>
          ) : null}
        </View>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('result.barLabel', {
          correct: score.correct,
          wrong: score.wrong,
          skipped: score.skipped,
        })}
        className="mt-4 flex-row gap-[3px]"
        style={{ height: 8 }}
      >
        {parts.map((part, i) => (
          <View
            key={i}
            className={`rounded-sm ${part.color}`}
            style={{ flex: part.count, borderRadius: 4 }}
          />
        ))}
      </View>
      <View className="mt-2.5 flex-row flex-wrap gap-4">
        <Legend count={score.correct} label={t('result.correct')} color="bg-primary" />
        <Legend count={score.wrong} label={t('result.wrong')} color="bg-wrong-line" />
        <Legend count={score.skipped} label={t('result.skipped')} color="bg-line-strong" />
      </View>
      <View className="mt-3.5 flex-row items-center gap-3.5 border-t border-line pt-3">
        <View className="flex-row items-center gap-1.5">
          <Icon name="target" size={14} tone="ink2" />
          <AppText size={12} className="text-ink2">
            {t(session.mode === 'exam' ? 'tests.exam' : 'tests.practice')}
          </AppText>
        </View>
        {session.timedOut ? (
          <View className="flex-row items-center gap-1.5">
            <Icon name="timer" size={14} tone="wrongInk" />
            <AppText size={12} className="text-wrong-ink">
              {t('result.timedOut')}
            </AppText>
          </View>
        ) : null}
        <View
          accessible
          accessibilityLabel={t('result.timeLabel', { time })}
          className="flex-row items-center gap-1.5"
        >
          <Icon name="clock" size={14} tone="ink2" />
          <AppText size={12} className="text-ink2">
            {time}
          </AppText>
        </View>
      </View>
    </View>
  );
}

function TopicRow({
  topic,
  fiqh,
  onReview,
  last,
}: {
  topic: TopicScore;
  fiqh: boolean;
  onReview: () => void;
  last: boolean;
}) {
  const { t } = useTranslation();
  // Isolated, so right-to-left text does not turn "0/2" into "2/0".
  const scoreText = isolate(
    t('result.topicScore', {
      correct: topic.correct,
      total: topic.total,
      percent: topic.percent,
    }),
  );
  return (
    <View className={`py-2.5 ${last ? '' : 'border-b border-line'}`}>
      <View className="flex-row items-center gap-2">
        {topic.icon ? <AppText size={15}>{topic.icon}</AppText> : null}
        {/* Its own column: as a direct row child, Android measured the Arabic kitab names too
            narrow and hid their second word (emulator, 2 Dec). */}
        <View className="flex-1">
          <AppText weight="medium" size={14} className="text-ink">
            {topic.label}
          </AppText>
        </View>
        {topic.weak ? (
          <Tap
            label={t(fiqh ? 'result.reviewTableLabel' : 'result.reviewLabel', {
              topic: topic.label,
            })}
            onPress={onReview}
            className="rounded-md bg-surface2 px-2 py-0.5"
          >
            <AppText weight="semibold" size={11} className="text-accent-ink" numberOfLines={1}>
              {t(fiqh ? 'result.reviewTable' : 'result.review')}
            </AppText>
          </Tap>
        ) : null}
        <AppText weight="semibold" size={13} className="text-ink">
          {scoreText}
        </AppText>
      </View>
      <View className="mt-1.5">
        <ProgressBar
          value={topic.percent / 100}
          height={6}
          label={`${topic.label}: ${scoreText}`}
        />
      </View>
    </View>
  );
}

function Result({ session }: { session: Session }) {
  const { t } = useTranslation();
  const reviewMistakes = usePractice((s) => s.reviewMistakes);
  const startFiqh = usePractice((s) => s.startFiqh);
  const language = useUiLanguage();
  const [save, retrySave] = useSaveAttempt(session);
  const savedId = session.savedAttemptId;
  const scope = attemptScope(session);
  // A mistakes review is compared with nothing (its score is over the mistakes only).
  const compareWith = session.review ? null : savedId;
  const previousState = useUserQuery(`tests:previous:${compareWith ?? 'none'}`, (db) =>
    compareWith ? previousAttempt(db, scope, compareWith) : Promise.resolve(null),
  );
  const previous =
    previousState.status === 'ready' && previousState.data ? previousState.data.percent : null;
  const score = scorePractice(session.questions, session.answers);
  const mistakes = score.wrong + score.skipped;
  const fiqh = session.kind === 'fiqh' && session.chapter !== null;
  // Quduri topics are kitabs: "Review" opens the kitab's first chapter.
  const chapters = useContentQuery('chapters:quduri', (db) => listChapters(db, 'quduri'));
  const review = (topic: TopicScore) => {
    if (fiqh && session.chapter) {
      router.push({ pathname: '/fiqh/[chapter]/tables', params: { chapter: session.chapter } });
      return;
    }
    const first =
      chapters.status === 'ready'
        ? chapters.data.find((chapter) => chapter.kitabId === topic.id)?.id
        : undefined;
    router.push({
      pathname: '/reader/[chapterId]',
      params: { chapterId: first ?? `${topic.id}-1` },
    });
  };
  const close = () => router.dismissTo(fiqh ? builderHref(session) : '/');

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View style={COLUMN} className="flex-row items-center px-2 pt-3">
        <IconButton icon="close" label={t('result.close')} onPress={close} />
        <AppText weight="semibold" size={16} className="flex-1 text-center text-ink">
          {t('result.title')}
        </AppText>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
      >
        <View style={COLUMN}>
          <ScoreCard
            score={score}
            session={session}
            previous={previous}
            save={save}
            onRetrySave={retrySave}
          />
          <AppText weight="semibold" size={12} className="mt-5 text-ink2">
            {t('result.byTopic')}
          </AppText>
          <View className="mt-2 rounded-2xl border border-line bg-surface px-3.5 py-1">
            {score.byTopic.map((topic, i) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                fiqh={fiqh}
                onReview={() => review(topic)}
                last={i === score.byTopic.length - 1}
              />
            ))}
          </View>
          <AnswersList questions={session.questions} answers={session.answers} />
          {session.mode === 'exam' ? (
            <View className="mt-3">
              <Button
                label={t('result.allAnswers')}
                variant="secondary"
                icon="list"
                onPress={() => router.push('/practice/answers')}
                block
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View className="px-5 pb-2 pt-3">
        <View style={COLUMN} className="gap-2.5">
          {mistakes > 0 ? (
            <Button
              label={t('result.mistakes', { count: mistakes })}
              size="lg"
              onPress={reviewMistakes}
              block
            />
          ) : null}
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              {fiqh && session.chapter ? (
                <Button
                  label={t('result.newQuestions')}
                  variant="secondary"
                  onPress={() => {
                    if (session.chapter)
                      startFiqh(
                        session.chapter,
                        session.topicIds,
                        session.questions.length,
                        language,
                      );
                  }}
                  block
                />
              ) : (
                <Button
                  label={t('result.newTest')}
                  variant="secondary"
                  onPress={() => router.dismissTo(builderHref(session))}
                  block
                />
              )}
            </View>
            <View className="flex-1">
              <Button
                label={t('result.home')}
                variant="secondary"
                onPress={() => router.dismissTo('/')}
                block
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

/**
 * The result of a test (Result.dc.html, Q-Natija.dc.html): score and the change since the previous
 * attempt, right / wrong / skipped, time, score per topic with "Review" under 70 %, the wrong answers,
 * all answers after an exam, and a new test of the mistakes. The test is saved once on arrival.
 */
export function ResultScreen() {
  const { t } = useTranslation();
  const session = usePractice((s) => s.session);
  // "Review wrong & skipped" starts a new test: show it.
  if (session && session.finishedAt === null) return <Redirect href="/practice" />;
  if (!session || session.finishedAt === null) {
    return (
      <Screen>
        <StateView
          kind="empty"
          title={t('result.emptyTitle')}
          body={t('result.emptyBody')}
          action={{ label: t('practice.toTests'), onPress: () => router.dismissTo('/tests') }}
        />
      </Screen>
    );
  }
  return <Result session={{ ...session, finishedAt: session.finishedAt }} />;
}
