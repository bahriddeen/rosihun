import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { SoonTag } from '@/components/Chip';
import { Tap } from '@/components/Pressable';
import { Segmented } from '@/components/Segmented';
import { Toggle } from '@/components/Toggle';
import { useColors } from '@/theme/useColors';

import { QUESTION_COUNTS, type QuestionCount } from './builder';

/** Practice (selected) and Exam (comes later): the test modes. */
export function ModePicker() {
  const { t } = useTranslation();
  const colors = useColors();
  const modes = [
    { key: 'practice', name: t('tests.practice'), note: t('tests.practiceNote'), soon: false },
    { key: 'exam', name: t('tests.exam'), note: t('tests.examNote'), soon: true },
  ];
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('tests.mode')} style={{ gap: 8 }}>
      {modes.map((mode) => {
        const selected = !mode.soon;
        return (
          <Tap
            key={mode.key}
            label={`${mode.name}, ${mode.note}`}
            role="radio"
            selected={selected}
            disabled={mode.soon}
            onPress={() => undefined}
            className={`flex-row items-center ${selected ? 'bg-primary-tint' : 'bg-surface'}`}
            style={{
              gap: 12,
              padding: 12,
              borderRadius: 14,
              borderWidth: selected ? 1.5 : 1,
              borderColor: selected ? colors.primary : colors.line,
              opacity: mode.soon ? 0.75 : 1,
            }}
          >
            <View
              className="items-center justify-center"
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: selected ? colors.primary : colors.lineStrong,
              }}
            >
              {selected ? (
                <View className="bg-primary" style={{ width: 10, height: 10, borderRadius: 5 }} />
              ) : null}
            </View>
            <View className="flex-1">
              <AppText weight="semibold" size={15} className="text-ink">
                {mode.name}
              </AppText>
              <AppText size={12} className="text-ink2">
                {mode.note}
              </AppText>
            </View>
            {mode.soon ? (
              <View>
                <SoonTag />
              </View>
            ) : null}
          </Tap>
        );
      })}
    </View>
  );
}

export function CountPicker({
  value,
  onChange,
  fit,
}: {
  value: QuestionCount;
  onChange: (count: QuestionCount) => void;
  /** Words decide the widths, so "Hammasi" fits in narrow places (phone footer, tablet column). */
  fit?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Segmented
      label={t('tests.count')}
      fit={fit}
      value={String(value)}
      onChange={(next) => onChange(next === 'all' ? 'all' : (Number(next) as QuestionCount))}
      options={QUESTION_COUNTS.map((count) => ({
        value: String(count),
        label: count === 'all' ? t('tests.countAll') : String(count),
      }))}
    />
  );
}

export type BuilderSummaryProps = {
  topicCount: number;
  available: number;
  startN: number;
  onStart: () => void;
};

/** "N topics chosen · M questions available" and the Start button. */
export function StartButton({ startN, onStart }: Pick<BuilderSummaryProps, 'startN' | 'onStart'>) {
  const { t } = useTranslation();
  return (
    <Button
      label={startN > 0 ? t('tests.start', { count: startN }) : t('tests.chooseTopic')}
      onPress={onStart}
      disabled={startN === 0}
      size="lg"
      block
    />
  );
}

export function Summary({
  topicCount,
  available,
}: Pick<BuilderSummaryProps, 'topicCount' | 'available'>) {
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

export type BuilderSettingsProps = BuilderSummaryProps & {
  count: QuestionCount;
  onCount: (count: QuestionCount) => void;
  onlyUnsolved: boolean;
  onOnlyUnsolved: (value: boolean) => void;
};

/** Step 3 on tablets (Tab-Tests.dc.html): mode, count, time limit (later), only unsolved, Start. */
export function BuilderSettings({
  count,
  onCount,
  onlyUnsolved,
  onOnlyUnsolved,
  ...summary
}: BuilderSettingsProps) {
  const { t } = useTranslation();
  const label = (text: string) => (
    <AppText weight="semibold" size={13} className="text-ink2" style={{ marginBottom: 8 }}>
      {text}
    </AppText>
  );
  return (
    <View style={{ gap: 18 }}>
      <View>
        {label(t('tests.mode'))}
        <ModePicker />
      </View>
      <View>
        {label(t('tests.count'))}
        <CountPicker value={count} onChange={onCount} fit />
      </View>
      <View className="flex-row items-center justify-between">
        <AppText weight="semibold" size={13} className="text-ink2">
          {t('tests.timeLimit')}
        </AppText>
        <View>
          <SoonTag />
        </View>
      </View>
      <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
        <AppText weight="medium" size={14} className="flex-1 text-ink">
          {t('tests.onlyUnsolvedLong')}
        </AppText>
        <Toggle
          value={onlyUnsolved}
          onValueChange={onOnlyUnsolved}
          label={t('tests.onlyUnsolvedLong')}
        />
      </View>
      <View className="border-t border-line" style={{ paddingTop: 14, gap: 12 }}>
        <Summary topicCount={summary.topicCount} available={summary.available} />
        <StartButton startN={summary.startN} onStart={summary.onStart} />
      </View>
    </View>
  );
}
