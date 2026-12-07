import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { percentText } from '@/features/stats/useUserStats';
import { isolate } from '@/lib/bidi';

import { deviceEmoji } from '../emoji';
import { randomRng } from '../rng';
import { ChoiceChips } from './ChoiceChips';
import {
  choose,
  currentItem,
  itemsLeft,
  rightCount,
  type SortingSet,
  type SortingState,
  startSorting,
} from './sorting';
import { useExerciseScore } from './useExerciseScore';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

/** What was put into one group so far, ✓ or ✗ (a wrong one also names its right group). */
function BinLog({ set, state, bin }: { set: SortingSet; state: SortingState; bin: number }) {
  const { t } = useTranslation();
  const entries = state.log.filter((entry) => entry.chosen === bin);
  if (entries.length === 0) return null;
  const items = new Map(set.items.map((item) => [item.id, item]));
  return (
    <View className="mt-2 gap-1">
      {entries.map((entry) => {
        const item = items.get(entry.id);
        if (!item) return null;
        const rightBin = set.bins[item.bin] ?? '';
        const label = entry.right
          ? t('fiqh.exercise.sortLogRight', { text: item.text })
          : t('fiqh.exercise.sortLogWrong', { text: item.text, bin: rightBin });
        return (
          <View key={entry.id} accessible accessibilityLabel={label} className="flex-row gap-1.5">
            <AppText
              weight="semibold"
              size={13}
              className={entry.right ? 'text-correct-ink' : 'text-wrong-ink'}
            >
              {entry.right ? '✓' : '✗'}
            </AppText>
            <View className="flex-1">
              <AppText size={13} className="text-ink">
                {item.text}
              </AppText>
              {entry.right ? null : (
                <AppText size={12} className="text-wrong-ink">
                  {t('fiqh.exercise.sortRightBin', { bin: rightBin })}
                </AppText>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Sorting (Q-Saralash.dc.html): one card at a time, put into its group with the group's button; each
 * choice is logged ✓ or ✗ under the group chosen. The score is the percent right of the last set
 * finished.
 */
export function SortingExercise({ chapter, sets }: { chapter: FiqhChapter; sets: SortingSet[] }) {
  const { t } = useTranslation();
  const record = useExerciseScore(chapter, 'sorting');
  const [rng] = useState(randomRng);
  const [setIndex, setSetIndex] = useState(0);
  const [state, setState] = useState<SortingState | null>(() =>
    sets[0] ? startSorting(sets[0], rng) : null,
  );
  const set = sets[setIndex];
  if (!set || !state) return null;
  const item = currentItem(state, set);
  const ok = rightCount(state);
  const bad = state.log.length - ok;
  const percent = state.log.length > 0 ? Math.round((ok / state.log.length) * 100) : 0;

  const put = (bin: number) => {
    const next = choose(state, set, bin);
    setState(next);
    if (itemsLeft(next) === 0 && next !== state)
      record(Math.round((rightCount(next) / next.log.length) * 100));
  };
  const openSet = (index: number) => {
    const next = sets[index];
    if (!next) return;
    setSetIndex(index);
    setState(startSorting(next, rng));
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 }}
    >
      <View style={COLUMN}>
        <ChoiceChips
          label={t('fiqh.exercise.setsLabel')}
          value={String(setIndex)}
          options={sets.map((s, i) => ({ value: String(i), label: s.name }))}
          onChange={(value) => openSet(Number(value))}
        />
        <AppText size={13} leading={1.5} className="mt-3 text-ink2">
          {t('fiqh.exercise.sortHelp')}
        </AppText>
        <AppText weight="semibold" size={13} className="mt-2 text-ink2">
          {t('fiqh.exercise.sortProgress', { ok, bad, left: itemsLeft(state) })}
        </AppText>

        <View className="mt-3 items-center rounded-2xl border border-line bg-surface px-4 py-5">
          <AppText size={12} className="text-ink2">
            {item ? t('fiqh.exercise.sortQuestion') : ''}
          </AppText>
          <AppText
            testID="sort-card"
            weight="semibold"
            size={20}
            leading={1.35}
            className="mt-1 text-center text-ink"
            accessibilityRole="header"
          >
            {item ? item.text : t('fiqh.exercise.sortDone')}
          </AppText>
          {item ? null : (
            <AppText size={14} className="mt-1 text-ink2">
              {t('fiqh.exercise.sortResult', {
                fraction: isolate(`${ok} / ${state.log.length}`),
                percent: percentText(percent),
              })}
            </AppText>
          )}
        </View>

        <View className="mt-3 flex-row flex-wrap" style={{ gap: 10 }}>
          {set.bins.map((bin, i) => (
            <View key={bin} style={{ flexGrow: 1, flexBasis: set.bins.length > 2 ? '30%' : '45%' }}>
              <Button
                label={deviceEmoji(bin)}
                variant="outline"
                size="lg"
                disabled={item === null}
                onPress={() => put(i)}
                block
              />
              <BinLog set={set} state={state} bin={i} />
            </View>
          ))}
        </View>

        {item ? null : (
          <View className="mt-4">
            <Button
              label={t('fiqh.exercise.restart')}
              icon="refresh"
              onPress={() => openSet(setIndex)}
              block
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
}
