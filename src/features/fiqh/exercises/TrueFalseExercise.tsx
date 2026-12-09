import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import type { FiqhChapter, FiqhTrueFalse } from '@/content/schema/fiqh';
import { RichTextView } from '@/features/practice/RichTextView';
import { reportError } from '@/lib/reportError';
import { useColors } from '@/theme/useColors';

import { deviceEmoji } from '../emoji';
import { randomRng } from '../rng';
import {
  answerRound,
  type Round,
  startRound,
  tickRound,
  timeLeft,
  type TrueFalseItem,
  trueFalseItem,
} from './trueFalse';
import { useExerciseScore } from './useExerciseScore';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;
const TICK_MS = 250;

function Stat({
  label,
  value,
  tone = 'text-ink',
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      className="flex-1 items-center rounded-xl border border-line bg-surface py-2"
    >
      <AppText weight="semibold" size={18} className={tone}>
        {value}
      </AppText>
      <AppText size={11} className="text-ink2">
        {label}
      </AppText>
    </View>
  );
}

function Missed({ item, answer }: { item: TrueFalseItem; answer: boolean }) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  return (
    <View className="mt-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3">
      <AppText size={12} className="text-ink2">
        {deviceEmoji(`${item.icon} ${item.topic}`.trim())}
      </AppText>
      <View className="mt-1">
        <RichTextView text={item.question} size={15} weight="medium" naskh={naskh} />
      </View>
      <View className="mt-2 flex-row flex-wrap items-center" style={{ gap: 6 }}>
        <AppText size={13} className="text-ink2">
          {t('fiqh.exercise.tfProposed')}:
        </AppText>
        <View className="flex-1">
          <RichTextView text={item.proposed} size={13} className="text-ink" />
        </View>
      </View>
      <View className="mt-1.5 flex-row items-center" style={{ gap: 6 }}>
        <View>
          <Chip
            label={t('fiqh.exercise.tfYourAnswer', {
              verdict: answer ? t('fiqh.exercise.tfTrue') : t('fiqh.exercise.tfFalse'),
            })}
            tone="wrong"
          />
        </View>
        <View>
          <Chip
            label={t('fiqh.exercise.tfTruth', {
              verdict: item.isTrue ? t('fiqh.exercise.tfTrue') : t('fiqh.exercise.tfFalse'),
            })}
            tone="correct"
          />
        </View>
      </View>
      <AppText weight="semibold" size={13} className="mt-2 text-correct-ink">
        {t('practice.correctAnswer')}
      </AppText>
      <RichTextView text={item.right} size={14} className="text-correct-ink" />
      <View className="mt-1.5">
        <RichTextView text={item.explanation} size={13} className="text-ink2" />
      </View>
    </View>
  );
}

/** Q-TF.dc.html's answer buttons: True green, False red, 64 pt tall. */
function VerdictButton({ verdict, onPress }: { verdict: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const ink = verdict ? colors.correctInk : colors.wrongInk;
  const label = verdict ? t('fiqh.exercise.tfTrue') : t('fiqh.exercise.tfFalse');
  return (
    <Tap
      label={label}
      onPress={onPress}
      className="flex-1 flex-row items-center justify-center"
      style={{
        minHeight: 64,
        gap: 8,
        borderRadius: 16,
        borderWidth: 1.5,
        backgroundColor: verdict ? colors.correctBg : colors.wrongBg,
        borderColor: verdict ? colors.correctLine : colors.wrongLine,
      }}
    >
      <Icon name={verdict ? 'check' : 'close'} size={22} color={ink} />
      <AppText weight="semibold" size={17} style={{ color: ink }}>
        {label}
      </AppText>
    </Tap>
  );
}

/**
 * True or false (Q-TF.dc.html, the client's 60-second round): is the proposed answer right? Right adds
 * a point and grows the streak; wrong resets the streak and costs 3 seconds. The clock is counted from
 * the start time. The score of the sitting is its best round.
 */
export function TrueFalseExercise({
  chapter,
  bank,
}: {
  chapter: FiqhChapter;
  bank: readonly FiqhTrueFalse[];
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const naskh = language === 'ar';
  const record = useExerciseScore(chapter, 'truefalse');
  const [rng] = useState(randomRng);
  const [round, setRound] = useState<Round | null>(null);
  const [now, setNow] = useState(Date.now);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const [failed, setFailed] = useState(false);
  const best = useRef(0);
  const running = round !== null && round.endedAt === null;

  useEffect(() => {
    if (!running) return;
    const update = () => {
      const time = Date.now();
      setNow(time);
      setRound((current) => (current ? tickRound(current, time) : current));
    };
    const timer = setInterval(update, TICK_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [running]);

  const nextItem = (): TrueFalseItem | null => {
    try {
      return trueFalseItem(chapter, language, rng, bank);
    } catch (error) {
      reportError(error, 'fiqh.truefalse');
      setFailed(true);
      return null;
    }
  };
  const start = () => {
    const first = nextItem();
    if (!first) return;
    const time = Date.now();
    setFailed(false);
    setFeedback(null);
    setNow(time);
    setRound(startRound(first, time));
  };
  const say = (answer: boolean) => {
    if (!round || round.endedAt !== null) return;
    const next = nextItem();
    if (!next) return;
    const time = Date.now();
    const answered = answerRound(round, answer, next, time);
    const right = answered.score > round.score;
    setNow(time);
    setRound(answered);
    setFeedback(right ? 'right' : 'wrong');
    if (right && answered.score > best.current) {
      best.current = answered.score;
      record(best.current);
    } else if (!right && best.current === 0) record(0);
  };

  if (failed)
    return <StateView kind="error" action={{ label: t('common.retry'), onPress: start }} />;

  if (round === null)
    return (
      <View className="flex-1 px-5 pt-6" style={COLUMN}>
        <View className="items-center rounded-2xl border border-line bg-surface px-4 py-6">
          <Icon name="bolt" size={32} tone="accentInk" />
          <AppText size={15} leading={1.5} className="mt-3 text-center text-ink">
            {t('fiqh.exercise.tfHelp')}
          </AppText>
          <View className="mt-5 self-stretch">
            <Button label={t('fiqh.exercise.tfStart')} size="lg" onPress={start} block />
          </View>
        </View>
      </View>
    );

  if (round.endedAt !== null)
    return (
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 }}
      >
        <View style={COLUMN}>
          <AppText weight="semibold" size={22} className="text-ink" accessibilityRole="header">
            {deviceEmoji(t('fiqh.exercise.tfTimeUp'))}
          </AppText>
          <View className="mt-3 flex-row" style={{ gap: 10 }}>
            <Stat label={t('fiqh.exercise.tfScore')} value={String(round.score)} />
            <Stat label={t('fiqh.exercise.tfBest')} value={String(round.best)} />
          </View>
          <View className="mt-4">
            <Button
              label={t('fiqh.exercise.tfPlayAgain')}
              size="lg"
              icon="refresh"
              onPress={start}
              block
            />
          </View>
          {round.missed.length > 0 ? (
            <>
              <AppText weight="semibold" size={16} className="mt-5 text-ink">
                {t('fiqh.exercise.tfMissed')}
              </AppText>
              {round.missed.map((miss, i) => (
                <Missed key={`${miss.item.id}-${i}`} item={miss.item} answer={miss.answer} />
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
    );

  const seconds = Math.ceil(timeLeft(round, now) / 1000);
  const item = round.current;
  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}
      >
        <View style={COLUMN}>
          <View className="flex-row" style={{ gap: 8 }}>
            <View
              accessible
              accessibilityLabel={t('fiqh.exercise.tfTimeLabel', { count: seconds })}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2 ${seconds <= 10 ? 'bg-wrong-bg' : 'bg-surface2'}`}
              style={{ gap: 6 }}
            >
              <Icon name="timer" size={16} tone={seconds <= 10 ? 'wrongInk' : 'ink2'} />
              <AppText
                weight="semibold"
                size={15}
                className={seconds <= 10 ? 'text-wrong-ink' : 'text-ink'}
              >
                {t('fiqh.exercise.tfSeconds', { count: seconds })}
              </AppText>
            </View>
          </View>
          <View className="mt-2 flex-row" style={{ gap: 8 }}>
            <Stat label={t('fiqh.exercise.tfScore')} value={String(round.score)} />
            <Stat
              label={t('fiqh.exercise.tfStreak')}
              value={String(round.streak)}
              tone="text-accent-ink"
            />
            <Stat label={t('fiqh.exercise.tfBest')} value={String(round.best)} />
          </View>

          <View className="mt-3 rounded-2xl border border-line bg-surface px-3.5 py-3.5">
            <AppText size={12} className="text-ink2">
              {deviceEmoji(`${item.icon} ${item.topic}`.trim())}
            </AppText>
            <View className="mt-1.5">
              <RichTextView text={item.question} size={17} weight="medium" naskh={naskh} />
            </View>
            <View className="mt-3 rounded-xl bg-surface2 px-3 py-2.5">
              <AppText size={12} className="text-ink2">
                {t('fiqh.exercise.tfProposed')}
              </AppText>
              <RichTextView text={item.proposed} size={16} weight="semibold" naskh={naskh} />
            </View>
          </View>

          {feedback ? (
            <View
              accessibilityLiveRegion="polite"
              className={`mt-3 rounded-xl px-3.5 py-2.5 ${feedback === 'right' ? 'bg-correct-bg' : 'bg-wrong-bg'}`}
            >
              <AppText
                weight="semibold"
                size={14}
                className={feedback === 'right' ? 'text-correct-ink' : 'text-wrong-ink'}
              >
                {feedback === 'right' ? t('fiqh.exercise.tfRight') : t('fiqh.exercise.tfWrong')}
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View style={COLUMN}>
          <View className="flex-row" style={{ gap: 10 }}>
            <VerdictButton verdict onPress={() => say(true)} />
            <VerdictButton verdict={false} onPress={() => say(false)} />
          </View>
          <AppText size={12} className="mt-2 text-center text-ink2">
            {t('fiqh.exercise.tfPenalty')}
          </AppText>
        </View>
      </View>
    </View>
  );
}
