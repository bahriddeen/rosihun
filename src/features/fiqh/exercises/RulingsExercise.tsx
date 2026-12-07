import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { isolate } from '@/lib/bidi';

import { deviceEmoji } from '../emoji';
import { type RulingsItem, rulingsSets } from '../questions';
import { ChoiceChips } from './ChoiceChips';
import { useExerciseScore } from './useExerciseScore';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

/** Picks of the sitting, by set, issue and imam: "0-3-1" → the option chosen. */
type Picks = Record<string, number>;
const pickKey = (set: number, item: number, group: number) => `${set}-${item}-${group}`;

function ImamRow({
  index,
  group,
  picked,
  onPick,
}: {
  index: number;
  group: RulingsItem['groups'][number];
  picked: number | undefined;
  onPick: (option: number) => void;
}) {
  const { t } = useTranslation();
  const decided = picked !== undefined;
  const right = picked === group.answer;
  return (
    <View
      testID={`imam-${index}`}
      accessibilityRole="radiogroup"
      accessibilityLabel={group.imam}
      className="mt-3"
    >
      <View className="flex-row items-center justify-between gap-2">
        <AppText weight="semibold" size={15} className="flex-1 text-ink">
          {group.imam}
        </AppText>
        {decided ? (
          <View>
            <Chip
              label={right ? t('fiqh.exercise.statusRight') : t('fiqh.exercise.statusWrong')}
              tone={right ? 'correct' : 'wrong'}
            />
          </View>
        ) : null}
      </View>
      <View className="mt-2 gap-2">
        {group.options.map((option, i) => {
          const isRight = decided && i === group.answer;
          const isWrong = decided && i === picked && !isRight;
          const label = isRight
            ? t('fiqh.exercise.optionRight', { text: option })
            : isWrong
              ? t('fiqh.exercise.optionWrong', { text: option })
              : option;
          return (
            <Tap
              key={i}
              role="radio"
              label={label}
              checked={picked === i}
              disabled={decided}
              onPress={() => onPick(i)}
              className={`justify-center rounded-xl px-3.5 py-2.5 ${isRight ? 'border-correct-line bg-correct-bg' : isWrong ? 'border-wrong-line bg-wrong-bg' : 'border-line bg-surface'}`}
              style={{ minHeight: 44, borderWidth: isRight || isWrong ? 1.5 : 1 }}
            >
              <AppText
                weight={isRight || isWrong ? 'semibold' : 'regular'}
                size={14}
                className={isRight ? 'text-correct-ink' : isWrong ? 'text-wrong-ink' : 'text-ink'}
              >
                {option}
              </AppText>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

/**
 * The Najasat rulings table (Q-Hukm.dc.html): for each issue, the ruling of Abu Hanifa, Abu Yusuf and
 * Imam Muhammad. One pick per imam: the right ruling then shows, and a wrong pick is marked. "Show basis"
 * gives every imam's ruling and its reason. The score of the sitting is the rulings got right.
 */
export function RulingsExercise() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const record = useExerciseScore('najasat', 'rulings');
  const sets = useMemo(() => rulingsSets(language), [language]);
  const [setIndex, setSetIndex] = useState(0);
  const [itemIndex, setItemIndex] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [basis, setBasis] = useState(false);
  // The sitting's count, kept apart from the picks so a set's restart does not lower it.
  const [tally, setTally] = useState({ right: 0, decided: 0 });
  const set = sets[setIndex];
  const item = set?.items[itemIndex];
  if (!set || !item) return <StateView kind="empty" />;

  const keys = item.groups.map((_, g) => pickKey(setIndex, itemIndex, g));
  const marked = keys.filter((key) => picks[key] !== undefined).length;
  const last = itemIndex === set.items.length - 1;

  const pick = (group: number, option: number) => {
    const key = pickKey(setIndex, itemIndex, group);
    if (picks[key] !== undefined) return;
    setPicks({ ...picks, [key]: option });
    const right = tally.right + (item.groups[group]?.answer === option ? 1 : 0);
    setTally({ right, decided: tally.decided + 1 });
    record(right);
  };
  const open = (nextSet: number, nextItem: number) => {
    setSetIndex(nextSet);
    setItemIndex(nextItem);
    setBasis(false);
  };
  const restart = () => {
    // A new round of this set: its picks are cleared; the sitting's count stays.
    setPicks(
      Object.fromEntries(Object.entries(picks).filter(([key]) => !key.startsWith(`${setIndex}-`))),
    );
    open(setIndex, 0);
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 }}
      >
        <View style={COLUMN}>
          <ChoiceChips
            label={t('fiqh.exercise.setsLabel')}
            value={String(setIndex)}
            options={sets.map((s, i) => ({ value: String(i), label: s.name }))}
            onChange={(value) => open(Number(value), 0)}
          />
          <AppText size={13} leading={1.5} className="mt-3 text-ink2">
            {t('fiqh.exercise.rulingsHelp')}
          </AppText>

          <View className="mt-3 rounded-2xl border border-line bg-surface px-3.5 py-3.5">
            <View className="flex-row items-center justify-between gap-2">
              <AppText weight="semibold" size={13} className="text-ink2">
                {t('fiqh.exercise.issueN', { n: itemIndex + 1 })}
              </AppText>
              <AppText size={12} className="text-ink2">
                {t('fiqh.exercise.marked', {
                  fraction: isolate(`${marked} / ${item.groups.length}`),
                })}
              </AppText>
            </View>
            <View className="mt-2 flex-row items-start gap-2.5">
              {item.icon ? <AppText size={22}>{deviceEmoji(item.icon)}</AppText> : null}
              <AppText
                weight="semibold"
                size={18}
                leading={1.35}
                className="flex-1 text-ink"
                accessibilityRole="header"
              >
                {item.word}
              </AppText>
            </View>
            {item.groups.map((group, g) => (
              <ImamRow
                key={`${setIndex}-${itemIndex}-${g}`}
                index={g}
                group={group}
                picked={picks[pickKey(setIndex, itemIndex, g)]}
                onPick={(option) => pick(g, option)}
              />
            ))}
            <View className="mt-3 items-start">
              <Button
                label={basis ? t('fiqh.exercise.hideBasis') : t('fiqh.exercise.showBasis')}
                variant="ghost"
                icon="eye"
                onPress={() => setBasis(!basis)}
              />
            </View>
            {basis ? (
              <View className="mt-1 rounded-xl bg-surface2 px-3.5 py-3">
                <AppText size={14} leading={1.5} className="text-ink">
                  {item.why}
                </AppText>
              </View>
            ) : null}
          </View>
          {tally.decided > 0 ? (
            <AppText size={13} className="mt-3 text-center text-ink2">
              {t('fiqh.exercise.rulingsScore', {
                fraction: isolate(`${tally.right} / ${tally.decided}`),
              })}
            </AppText>
          ) : null}
        </View>
      </ScrollView>
      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View style={COLUMN}>
          <Button
            label={last ? t('fiqh.exercise.restart') : t('fiqh.exercise.nextIssue')}
            size="lg"
            icon={last ? 'refresh' : undefined}
            onPress={last ? restart : () => open(setIndex, itemIndex + 1)}
            block
          />
        </View>
      </View>
    </View>
  );
}
