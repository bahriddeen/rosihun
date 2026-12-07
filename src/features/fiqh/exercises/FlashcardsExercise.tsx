import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { isolate, paragraphDirectionMark } from '@/lib/bidi';
import { reportError } from '@/lib/reportError';

import { randomRng } from '../rng';
import { ChoiceChips } from './ChoiceChips';
import {
  again,
  type CardsState,
  currentCard,
  deckTopics,
  type Flashcard,
  know,
  shuffleCards,
  startCards,
} from './flashcards';
import { useExerciseScore } from './useExerciseScore';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;
const ALL = '__all__';
const FLIP_MS = 220;

/** The system's "reduce motion" setting: with it on, the card turns over without the animation. */
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => {
        if (alive) setReduce(value);
      },
      (error: unknown) => reportError(error, 'fiqh.flashcards.motion'),
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}

/** Text that may start with an Arabic word, kept in the reading order of the line (AGENTS.md). */
function Line({ text, size, className }: { text: string; size: number; className: string }) {
  return (
    <AppText size={size} leading={1.4} className={className}>
      {paragraphDirectionMark(text)}
      {text}
    </AppText>
  );
}

/**
 * Memory cards (Q-Karta.dc.html): tap the card to turn it over; Know takes it out of the pile and
 * counts it, Again sends it to the end; topic chips and Shuffle. The score of the sitting is the number
 * of cards marked known.
 */
export function FlashcardsExercise({ chapter, deck }: { chapter: FiqhChapter; deck: Flashcard[] }) {
  const { t } = useTranslation();
  const record = useExerciseScore(chapter, 'flashcards');
  const reduceMotion = useReduceMotion();
  const [rng] = useState(randomRng);
  const [topic, setTopic] = useState(ALL);
  const shown = topic === ALL ? deck : deck.filter((card) => card.topic === topic);
  const [state, setState] = useState<CardsState>(() => startCards(deck));
  const [knownTotal, setKnownTotal] = useState(0);
  const [turn] = useState(() => new Animated.Value(0));
  const card = currentCard(state, shown);

  const flip = () => {
    setState({ ...state, flipped: !state.flipped });
    if (reduceMotion) return;
    // The new face turns in from edge-on.
    turn.setValue(1);
    Animated.timing(turn, { toValue: 0, duration: FLIP_MS, useNativeDriver: true }).start();
  };
  const markKnown = () => {
    setState(know(state));
    setKnownTotal(knownTotal + 1);
    record(knownTotal + 1);
  };
  const chooseTopic = (next: string) => {
    setTopic(next);
    setState(startCards(next === ALL ? deck : deck.filter((c) => c.topic === next)));
  };
  const rotateY = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 }}
    >
      <View style={COLUMN}>
        <ChoiceChips
          label={t('fiqh.exercise.topicsLabel')}
          value={topic}
          options={[
            { value: ALL, label: t('fiqh.exercise.allTopics') },
            ...deckTopics(deck).map((name) => ({ value: name, label: name })),
          ]}
          onChange={chooseTopic}
        />

        {card ? (
          <>
            <AppText size={13} className="mt-3 text-ink2">
              {t('fiqh.exercise.cardsProgress', {
                fraction: isolate(`${state.index + 1} / ${state.order.length}`),
                known: state.known,
              })}
            </AppText>
            <Animated.View style={{ transform: [{ perspective: 800 }, { rotateY }] }}>
              <Tap
                label={
                  state.flipped ? t('fiqh.exercise.flipToFront') : t('fiqh.exercise.flipToBack')
                }
                onPress={flip}
                className={`mt-2 rounded-[20px] px-4 py-5 ${state.flipped ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
                style={{ minHeight: 240, borderWidth: state.flipped ? 1.5 : 1 }}
              >
                <View className="self-start rounded-full bg-surface2 px-2.5 py-1">
                  <AppText size={12} className="text-ink2">
                    {card.topic}
                  </AppText>
                </View>
                {state.flipped ? (
                  <View className="mt-3 gap-2">
                    <Line text={card.front} size={15} className="text-ink2" />
                    <Line text={card.back} size={20} className="text-ink" />
                    <Line text={card.explanation} size={14} className="text-ink2" />
                  </View>
                ) : (
                  <View className="mt-4">
                    <Line text={card.front} size={21} className="text-ink" />
                  </View>
                )}
                <View className="mt-4 flex-row items-center" style={{ gap: 6 }}>
                  <Icon name="flip" size={14} tone="ink2" />
                  <AppText size={12} className="text-ink2">
                    {state.flipped ? t('fiqh.exercise.flipToFront') : t('fiqh.exercise.flipToBack')}
                  </AppText>
                </View>
              </Tap>
            </Animated.View>
            <View className="mt-3 flex-row" style={{ gap: 10 }}>
              <View className="flex-1">
                <Button
                  label={t('fiqh.exercise.again')}
                  variant="secondary"
                  size="lg"
                  icon="refresh"
                  onPress={() => setState(again(state))}
                  block
                />
              </View>
              <View className="flex-1">
                <Button
                  label={t('fiqh.exercise.know')}
                  size="lg"
                  icon="check"
                  onPress={markKnown}
                  block
                />
              </View>
            </View>
            <View className="mt-2.5">
              <Button
                label={t('fiqh.exercise.shuffle')}
                variant="ghost"
                icon="shuffle"
                onPress={() => setState(shuffleCards(state, rng))}
                block
              />
            </View>
          </>
        ) : (
          <View className="mt-4 items-center rounded-2xl border border-correct-line bg-correct-bg px-4 py-6">
            <AppText
              weight="semibold"
              size={18}
              className="text-correct-ink"
              accessibilityRole="header"
            >
              {t('fiqh.exercise.cardsDone')}
            </AppText>
            <AppText size={14} className="mt-1 text-center text-correct-ink">
              {t('fiqh.exercise.cardsDoneBody', { count: state.known })}
            </AppText>
            <View className="mt-4 self-stretch">
              <Button
                label={t('fiqh.exercise.restart')}
                icon="refresh"
                onPress={() => chooseTopic(topic)}
                block
              />
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
