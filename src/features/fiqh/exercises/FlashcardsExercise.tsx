import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { isolate } from '@/lib/bidi';

import { randomRng } from '../rng';
import { ChoiceChips } from './ChoiceChips';
import { FlashcardCard } from './FlashcardCard';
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
/**
 * Memory cards (Q-Karta.dc.html): tap the card to turn it over; Know takes it out of the pile and
 * counts it, Again sends it to the end; topic chips and Shuffle. The score of the sitting is the number
 * of cards marked known.
 */
export function FlashcardsExercise({ chapter, deck }: { chapter: FiqhChapter; deck: Flashcard[] }) {
  const { t } = useTranslation();
  const record = useExerciseScore(chapter, 'flashcards');
  const [rng] = useState(randomRng);
  const [topic, setTopic] = useState(ALL);
  const shown = topic === ALL ? deck : deck.filter((card) => card.topic === topic);
  const [state, setState] = useState<CardsState>(() => startCards(deck));
  const [knownTotal, setKnownTotal] = useState(0);
  const card = currentCard(state, shown);

  const markKnown = () => {
    setState(know(state));
    setKnownTotal(knownTotal + 1);
    record(knownTotal + 1);
  };
  const chooseTopic = (next: string) => {
    setTopic(next);
    setState(startCards(next === ALL ? deck : deck.filter((c) => c.topic === next)));
  };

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
            <FlashcardCard
              card={card}
              flipped={state.flipped}
              onFlip={() => setState({ ...state, flipped: !state.flipped })}
            />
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
