import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Tap } from '@/components/Pressable';
import { RadioDot } from '@/components/RadioDot';
import { Segmented } from '@/components/Segmented';
import { Toggle } from '@/components/Toggle';
import { useColors } from '@/theme/useColors';

import type { TestMode } from '@/stores/practice';

import { QUESTION_COUNTS, type QuestionCount, TIME_LIMITS, type TimeLimit } from './builder';
import type { Builder } from './useBuilder';

/** Practice and Exam: the test modes. */
export function ModePicker({
  value,
  onChange,
}: {
  value: TestMode;
  onChange: (mode: TestMode) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const modes = [
    { key: 'practice' as const, name: t('tests.practice'), note: t('tests.practiceNote') },
    { key: 'exam' as const, name: t('tests.exam'), note: t('tests.examNote') },
  ];
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('tests.mode')} style={{ gap: 8 }}>
      {modes.map((mode) => {
        const selected = mode.key === value;
        return (
          <Tap
            key={mode.key}
            label={`${mode.name}, ${mode.note}`}
            role="radio"
            selected={selected}
            onPress={() => onChange(mode.key)}
            className={`flex-row items-center ${selected ? 'bg-primary-tint' : 'bg-surface'}`}
            style={{
              gap: 12,
              padding: 12,
              borderRadius: 14,
              borderWidth: selected ? 1.5 : 1,
              borderColor: selected ? colors.primary : colors.line,
            }}
          >
            <RadioDot on={selected} />
            <View className="flex-1">
              <AppText weight="semibold" size={15} className="text-ink">
                {mode.name}
              </AppText>
              <AppText size={12} className="text-ink2">
                {mode.note}
              </AppText>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

/** The exam's time limit: none, 10, 20 or 30 minutes. */
export function TimeLimitPicker({
  value,
  onChange,
}: {
  value: TimeLimit;
  onChange: (limit: TimeLimit) => void;
}) {
  const { t } = useTranslation();
  return (
    <Segmented
      label={t('tests.timeLimit')}
      fit
      value={String(value)}
      onChange={(next) => onChange(TIME_LIMITS.find((limit) => String(limit) === next) ?? 0)}
      options={TIME_LIMITS.map((limit) => ({
        value: String(limit),
        label: limit === 0 ? t('tests.noLimit') : t('tests.minutes', { n: limit }),
      }))}
    />
  );
}

/** The mode, and the time limit under it when the exam is chosen. */
export function ModeSettings({ builder }: { builder: Builder }) {
  const { t } = useTranslation();
  const { state } = builder;
  return (
    <View style={{ gap: 14 }}>
      <ModePicker value={state.mode} onChange={builder.setMode} />
      {state.mode === 'exam' ? (
        <View>
          <AppText weight="semibold" size={13} className="text-ink2" style={{ marginBottom: 8 }}>
            {t('tests.timeLimit')}
          </AppText>
          <TimeLimitPicker value={state.timeLimit} onChange={builder.setTimeLimit} />
        </View>
      ) : null}
    </View>
  );
}

export function CountPicker({
  value,
  onChange,
  fit,
  compact,
}: {
  value: QuestionCount;
  onChange: (count: QuestionCount) => void;
  /** Words decide the widths, so "Hammasi" fits in narrow places (phone footer, tablet column). */
  fit?: boolean;
  /** Only as wide as the words (the phone footer, beside the summary). */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Segmented
      label={t('tests.count')}
      fit={fit}
      compact={compact}
      value={String(value)}
      onChange={(next) => onChange(next === 'all' ? 'all' : (Number(next) as QuestionCount))}
      options={QUESTION_COUNTS.map((count) => ({
        value: String(count),
        label: count === 'all' ? t('tests.countAll') : String(count),
      }))}
    />
  );
}

/** Start, saying how many questions it gives, or why it can't start. */
export function StartButton({ builder, size = 'lg' }: { builder: Builder; size?: 'lg' | 'bar' }) {
  const { t } = useTranslation();
  const { startN } = builder;
  const label =
    startN > 0
      ? t('tests.start', { count: startN })
      : builder.allSolved
        ? t('tests.allSolved')
        : t('tests.chooseTopic');
  return <Button label={label} onPress={builder.start} disabled={startN === 0} size={size} block />;
}

/** "N topics chosen · M questions available". */
export function Summary({ topicCount, available }: { topicCount: number; available: number }) {
  const { t } = useTranslation();
  return (
    <View>
      <AppText size={12} className="text-ink2" numberOfLines={1}>
        {t('tests.summaryTopics', { count: topicCount })}
      </AppText>
      <AppText weight="semibold" size={15} className="text-ink" numberOfLines={2}>
        {t('tests.summaryQuestions', { count: available })}
      </AppText>
    </View>
  );
}

/** Step 3 on tablets (Tab-Tests.dc.html): mode, time limit, count, only unsolved, Start. */
export function BuilderSettings({ builder }: { builder: Builder }) {
  const { t } = useTranslation();
  const { state } = builder;
  const label = (text: string) => (
    <AppText weight="semibold" size={13} className="text-ink2" style={{ marginBottom: 8 }}>
      {text}
    </AppText>
  );
  return (
    <View style={{ gap: 18 }}>
      <View>
        {label(t('tests.mode'))}
        <ModeSettings builder={builder} />
      </View>
      <View>
        {label(t('tests.count'))}
        <CountPicker value={state.count} onChange={builder.setCount} fit />
      </View>
      <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
        <AppText weight="medium" size={14} className="flex-1 text-ink">
          {t('tests.onlyUnsolvedLong')}
        </AppText>
        <Toggle
          value={state.onlyUnsolved}
          onValueChange={builder.setOnlyUnsolved}
          label={t('tests.onlyUnsolvedLong')}
        />
      </View>
      <View className="border-t border-line" style={{ paddingTop: 14, gap: 12 }}>
        <Summary topicCount={state.topicIds.length} available={builder.available} />
        <StartButton builder={builder} />
      </View>
    </View>
  );
}
