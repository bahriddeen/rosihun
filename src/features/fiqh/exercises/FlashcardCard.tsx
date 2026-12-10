import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { paragraphDirectionMark } from '@/lib/bidi';
import { reportError } from '@/lib/reportError';

import type { Flashcard } from './flashcards';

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
 * A memory card (Q-Karta.dc.html): the question face up; a tap turns it to the answer and its
 * explanation, with a short turn-over animation (none when the phone asks for reduced motion).
 * Used by the chapter exercise and by Resources' daily review.
 */
export function FlashcardCard({
  card,
  flipped,
  onFlip,
}: {
  card: Flashcard;
  flipped: boolean;
  onFlip: () => void;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const [turn] = useState(() => new Animated.Value(0));
  const flip = () => {
    onFlip();
    if (reduceMotion) return;
    // The new face turns in from edge-on.
    turn.setValue(1);
    Animated.timing(turn, { toValue: 0, duration: FLIP_MS, useNativeDriver: true }).start();
  };
  const rotateY = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });
  const hint = flipped ? t('fiqh.exercise.flipToFront') : t('fiqh.exercise.flipToBack');

  return (
    <Animated.View style={{ transform: [{ perspective: 800 }, { rotateY }] }}>
      <Tap
        label={hint}
        onPress={flip}
        className={`mt-2 rounded-[20px] px-4 py-5 ${flipped ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
        style={{ minHeight: 240, borderWidth: flipped ? 1.5 : 1 }}
      >
        <View className="self-start rounded-full bg-surface2 px-2.5 py-1">
          <AppText size={12} className="text-ink2">
            {card.topic}
          </AppText>
        </View>
        {flipped ? (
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
            {hint}
          </AppText>
        </View>
      </Tap>
    </Animated.View>
  );
}
