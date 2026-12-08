import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, TextInput, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import type { Lang } from '@/content/schema/common';
import { RichTextView } from '@/features/practice/RichTextView';
import { reportError } from '@/lib/reportError';
import { uiFontFamily } from '@/theme/fonts';
import { useColors } from '@/theme/useColors';

import {
  type GeneratedQuestion,
  hintFor,
  questionCategories,
  type Workshop,
  workshopCategories,
  workshopProblem,
} from '../questions';
import { randomRng } from '../rng';
import { ChoiceChips } from './ChoiceChips';
import { useExerciseScore } from './useExerciseScore';
import { checkWorkshop, workshopSolution } from './workshop';

type Chapter = 'zakat' | 'fasting';
type Problem = { question: GeneratedQuestion; work: Workshop };
type Status = 'idle' | 'wrong' | 'right' | 'shown';
type Animal = 'CZ' | 'HK' | 'BL' | 'BM' | 'SH' | 'TB' | 'MS';
const ANIMALS: readonly string[] = ['CZ', 'HK', 'BL', 'BM', 'SH', 'TB', 'MS'];
const isAnimal = (key: string): key is Animal => ANIMALS.includes(key);

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function newProblem(
  chapter: Chapter,
  category: string,
  lang: Lang,
  rng: () => number,
): Problem | null {
  try {
    return workshopProblem(chapter, category, lang, rng);
  } catch (error) {
    reportError(error, 'fiqh.workshop');
    return null;
  }
}

function Counter({
  animal,
  count,
  onChange,
}: {
  animal: Animal;
  count: number;
  onChange: (count: number) => void;
}) {
  const { t } = useTranslation();
  const name = t(`fiqh.exercise.animals.${animal}.name`);
  return (
    <View className="flex-row items-center gap-2 py-2">
      <View className="flex-1">
        <AppText weight="semibold" size={15} className="text-ink">
          {name}
        </AppText>
        <AppText size={12} className="text-ink2">
          {t(`fiqh.exercise.animals.${animal}.age`)}
        </AppText>
      </View>
      <IconButton
        icon="minus"
        variant="outline"
        label={t('fiqh.exercise.less', { name })}
        onPress={() => onChange(Math.max(0, count - 1))}
      />
      <AppText
        weight="semibold"
        size={18}
        accessibilityLabel={t('fiqh.exercise.countLabel', { name, count })}
        className={count > 0 ? 'text-primary' : 'text-ink2'}
        style={{ minWidth: 28, textAlign: 'center' }}
      >
        {count}
      </AppText>
      <IconButton
        icon="plus"
        variant="outline"
        label={t('fiqh.exercise.more', { name })}
        onPress={() => onChange(count + 1)}
      />
    </View>
  );
}

function NumberAnswer({
  chapter,
  unit,
  value,
  none,
  onValue,
  onNone,
}: {
  chapter: Chapter;
  unit: string;
  value: string;
  none: boolean;
  onValue: (value: string) => void;
  onNone: () => void;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  return (
    <View className="gap-2.5">
      {/* The border is on the View: Android keeps a TextInput's own underline (AGENTS.md, Phase 3). */}
      <View
        className="flex-row items-center gap-2 rounded-xl border border-line bg-surface px-3.5"
        style={{ minHeight: 48 }}
      >
        <TextInput
          value={value}
          onChangeText={onValue}
          keyboardType="decimal-pad"
          accessibilityLabel={t('fiqh.exercise.valueLabel', { unit })}
          underlineColorAndroid="transparent"
          className="flex-1"
          style={{
            fontFamily: uiFontFamily(language, 'semibold'),
            fontSize: 17,
            color: colors.ink,
            paddingVertical: 10,
          }}
        />
        <AppText size={15} className="text-ink2">
          {unit}
        </AppText>
      </View>
      <Tap
        role="checkbox"
        label={t(`fiqh.exercise.none.${chapter}`)}
        checked={none}
        onPress={onNone}
        className={`flex-row items-center gap-2 self-start rounded-full px-3.5 ${none ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
        style={{ minHeight: 38, borderWidth: none ? 1.5 : 1 }}
      >
        {none ? <Icon name="check" size={16} tone="primary" /> : null}
        <AppText weight="medium" size={14} className={none ? 'text-primary' : 'text-ink'}>
          {t(`fiqh.exercise.none.${chapter}`)}
        </AppText>
      </Tap>
    </View>
  );
}

function Feedback({ status, problem }: { status: Status; problem: Problem }) {
  const { t } = useTranslation();
  if (status === 'idle') return null;
  if (status === 'wrong')
    return (
      <View className="mt-3 rounded-2xl border border-wrong-line bg-wrong-bg px-3.5 py-3">
        <AppText weight="semibold" size={14} className="text-wrong-ink">
          {t('fiqh.exercise.tryAgain')}
        </AppText>
      </View>
    );
  const right = status === 'right';
  return (
    <View
      className={`mt-3 rounded-2xl border px-3.5 py-3 ${right ? 'border-correct-line bg-correct-bg' : 'border-line bg-surface2'}`}
    >
      <AppText
        weight="semibold"
        size={15}
        className={right ? 'text-correct-ink' : 'text-ink'}
        accessibilityRole="header"
      >
        {right ? t('fiqh.exercise.right') : t('fiqh.exercise.solution')}
      </AppText>
      <View className="mt-1">
        <RichTextView
          text={problem.question.explanation}
          size={14}
          className={right ? 'text-correct-ink' : 'text-ink'}
        />
      </View>
    </View>
  );
}

/**
 * The calculation workshop (Q-Hisob.dc.html): a new problem from the client's question maker, answered
 * with a − / + counter per animal or a number; Check, Hint, Show solution, New problem. The score of the
 * sitting is the number of problems solved (Show solution does not count).
 */
export function WorkshopExercise({ chapter }: { chapter: Chapter }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const record = useExerciseScore(chapter, 'workshop');
  const [rng] = useState(randomRng);
  const keys = workshopCategories(chapter);
  const categories = questionCategories(chapter, language).filter((c) => keys.includes(c.key));
  const [category, setCategory] = useState(keys[0] ?? '');
  const [problem, setProblem] = useState(() => newProblem(chapter, category, language, rng));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [value, setValue] = useState('');
  const [none, setNone] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [hint, setHint] = useState(false);
  const [solved, setSolved] = useState(0);
  // Touching an answer after "Right!" asks for Check again; the problem still counts once.
  const [counted, setCounted] = useState(false);

  const ask = (next: string) => {
    setCategory(next);
    setProblem(newProblem(chapter, next, language, rng));
    setCounts({});
    setValue('');
    setNone(false);
    setStatus('idle');
    setHint(false);
    setCounted(false);
  };
  const edited = () => {
    if (status !== 'shown') setStatus('idle');
  };

  if (problem === null)
    return (
      <StateView kind="error" action={{ label: t('common.retry'), onPress: () => ask(category) }} />
    );
  const { question, work } = problem;

  const check = () => {
    if (status === 'right' || status === 'shown') return;
    const right = checkWorkshop(work, work.type === 'herd' ? { counts } : { value, none });
    setStatus(right ? 'right' : 'wrong');
    if (right && !counted) {
      setCounted(true);
      setSolved(solved + 1);
      record(solved + 1);
    } else if (!right && solved === 0) record(0);
  };
  const showSolution = () => {
    const solution = workshopSolution(work);
    if (solution.type === 'herd') setCounts(solution.counts);
    else {
      setValue(solution.value === null ? '' : String(solution.value));
      setNone(solution.value === null);
    }
    if (status !== 'right') setStatus('shown');
  };

  return (
    <ScrollView
      testID="workshop-page"
      className="flex-1"
      keyboardShouldPersistTaps="handled"
      // The answer field stays above the keyboard (iOS); dragging puts away the number keypad, which
      // has no Done key.
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 }}
    >
      <View style={COLUMN}>
        <ChoiceChips
          label={t('fiqh.exercise.categoriesLabel')}
          value={category}
          options={categories.map((c) => ({ value: c.key, label: `${c.icon} ${c.name}`.trim() }))}
          onChange={ask}
        />
        <AppText size={13} leading={1.5} className="mt-3 text-ink2">
          {t('fiqh.exercise.help')}
        </AppText>

        <View className="mt-3 rounded-2xl border border-line bg-surface px-3.5 py-3">
          <View className="flex-row items-center justify-between">
            <AppText weight="semibold" size={13} className="text-ink2">
              {t('fiqh.exercise.problem')}
            </AppText>
            <Button
              label={t('fiqh.exercise.newProblem')}
              variant="ghost"
              icon="refresh"
              onPress={() => ask(category)}
            />
          </View>
          <RichTextView text={question.text} size={17} weight="medium" />
        </View>

        <View className="mt-3 rounded-2xl border border-line bg-surface px-3.5 py-3">
          <AppText weight="semibold" size={13} className="mb-1 text-ink2">
            {t('fiqh.exercise.yourAnswer')}
          </AppText>
          {work.type === 'herd' ? (
            work.keys.filter(isAnimal).map((animal) => (
              <Counter
                key={animal}
                animal={animal}
                count={counts[animal] ?? 0}
                onChange={(count) => {
                  setCounts({ ...counts, [animal]: count });
                  edited();
                }}
              />
            ))
          ) : (
            <NumberAnswer
              chapter={chapter}
              unit={work.unit}
              value={value}
              none={none}
              onValue={(next) => {
                setValue(next);
                setNone(false);
                edited();
              }}
              onNone={() => {
                setNone(!none);
                setValue('');
                edited();
              }}
            />
          )}
        </View>

        <Feedback status={status} problem={problem} />
        {hint ? (
          <View className="mt-3 flex-row items-start gap-2.5 rounded-2xl bg-surface2 px-3.5 py-3">
            <Icon name="bulb" size={18} tone="accentInk" />
            <AppText size={14} leading={1.5} className="flex-1 text-ink">
              {hintFor(chapter, category, language)}
            </AppText>
          </View>
        ) : null}

        <View className="mt-4 gap-2.5">
          <Button label={t('fiqh.exercise.check')} size="lg" onPress={check} block />
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Button
                label={t('fiqh.exercise.hint')}
                variant="secondary"
                icon="bulb"
                onPress={() => setHint(!hint)}
                block
              />
            </View>
            <View className="flex-1">
              <Button
                label={t('fiqh.exercise.showSolution')}
                variant="secondary"
                onPress={showSolution}
                block
              />
            </View>
          </View>
        </View>
        <AppText size={13} className="mt-3 text-center text-ink2">
          {t('fiqh.exercise.solved', { count: solved })}
        </AppText>
      </View>
    </ScrollView>
  );
}
