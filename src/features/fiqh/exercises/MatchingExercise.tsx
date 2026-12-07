import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { isolate } from '@/lib/bidi';

import { deviceEmoji } from '../emoji';
import { randomRng } from '../rng';
import { ChoiceChips } from './ChoiceChips';
import {
  isFinished,
  type MatchingSet,
  type MatchingState,
  pickLeft,
  pickRight,
  reshuffle,
  startMatching,
} from './matching';
import { useExerciseScore } from './useExerciseScore';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function MatchCard({
  text,
  done,
  selected,
  flash,
  onPress,
}: {
  text: string;
  done: boolean;
  selected: boolean;
  flash: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const look = done
    ? 'border-correct-line bg-correct-bg'
    : selected
      ? 'border-primary bg-primary-tint'
      : flash
        ? 'border-wrong-line bg-wrong-bg'
        : 'border-line bg-surface';
  const ink = done
    ? 'text-correct-ink'
    : selected
      ? 'text-primary'
      : flash
        ? 'text-wrong-ink'
        : 'text-ink';
  return (
    <Tap
      label={done ? t('fiqh.exercise.cardMatched', { text }) : text}
      selected={selected}
      disabled={done}
      onPress={onPress}
      className={`justify-center rounded-xl px-3 py-2.5 ${look}`}
      style={{ minHeight: 52, borderWidth: done || selected || flash ? 1.5 : 1 }}
    >
      <AppText weight={done || selected ? 'semibold' : 'regular'} size={14} className={ink}>
        {deviceEmoji(text)}
      </AppText>
    </Tap>
  );
}

/**
 * Matching (Q-Moslash.dc.html): tap a card in the first column, then its partner in the second. A right
 * pair turns green and locks; a wrong partner flashes red and counts a mistake. The score of the
 * sitting is the number of sets finished without a mistake.
 */
export function MatchingExercise({ chapter, sets }: { chapter: FiqhChapter; sets: MatchingSet[] }) {
  const { t } = useTranslation();
  const record = useExerciseScore(chapter, 'matching');
  const [rng] = useState(randomRng);
  const [setIndex, setSetIndex] = useState(0);
  const [state, setState] = useState<MatchingState | null>(() =>
    sets[0] ? startMatching(sets[0], rng) : null,
  );
  const [flawless, setFlawless] = useState(0);
  const set = sets[setIndex];
  if (!set || !state) return null;
  const text = new Map(set.pairs.map((pair) => [pair.id, pair]));
  const finished = isFinished(state);

  const update = (next: MatchingState) => {
    setState(next);
    if (isFinished(next) && !finished && next.mistakes === 0) {
      setFlawless(flawless + 1);
      record(flawless + 1);
    } else if (isFinished(next) && !finished && flawless === 0) record(0);
  };
  const openSet = (index: number) => {
    const next = sets[index];
    if (!next) return;
    setSetIndex(index);
    setState(startMatching(next, rng));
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
          {t('fiqh.exercise.matchHelp')}
        </AppText>
        <View className="mt-3">
          <ProgressBar
            value={state.done.length / state.left.length}
            label={t('fiqh.exercise.matchProgress', {
              fraction: isolate(`${state.done.length} / ${state.left.length}`),
              mistakes: state.mistakes,
            })}
            height={6}
          />
          <AppText size={13} className="mt-1.5 text-ink2">
            {t('fiqh.exercise.matchProgress', {
              fraction: isolate(`${state.done.length} / ${state.left.length}`),
              mistakes: state.mistakes,
            })}
          </AppText>
        </View>

        {finished ? (
          <View className="mt-3 rounded-2xl border border-correct-line bg-correct-bg px-3.5 py-3">
            <AppText weight="semibold" size={15} className="text-correct-ink">
              {deviceEmoji(t('fiqh.exercise.allMatched'))}
            </AppText>
            {state.mistakes === 0 ? (
              <AppText size={14} className="mt-0.5 text-correct-ink">
                {t('fiqh.exercise.flawless')}
              </AppText>
            ) : null}
          </View>
        ) : null}

        <View testID="match-columns" className="mt-3 flex-row" style={{ gap: 10 }}>
          <View
            testID="match-left"
            accessibilityLabel={t('fiqh.exercise.firstColumn')}
            className="flex-1"
            style={{ gap: 8 }}
          >
            {state.left.map((id) => (
              <MatchCard
                key={id}
                text={text.get(id)?.left ?? ''}
                done={state.done.includes(id)}
                selected={state.selected === id}
                flash={false}
                onPress={() => update(pickLeft(state, id))}
              />
            ))}
          </View>
          <View
            testID="match-right"
            accessibilityLabel={t('fiqh.exercise.secondColumn')}
            className="flex-1"
            style={{ gap: 8 }}
          >
            {state.right.map((id) => (
              <MatchCard
                key={id}
                text={text.get(id)?.right ?? ''}
                done={state.done.includes(id)}
                selected={false}
                flash={state.flash === id}
                onPress={() => update(pickRight(state, id))}
              />
            ))}
          </View>
        </View>

        <View className="mt-4">
          <Button
            label={t('fiqh.exercise.reshuffle')}
            variant="secondary"
            icon="shuffle"
            onPress={() => setState(reshuffle(state, rng))}
            block
          />
        </View>
      </View>
    </ScrollView>
  );
}
