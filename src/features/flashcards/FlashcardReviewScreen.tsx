import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { QueryView } from '@/content/QueryView';
import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';
import { saveCardReview } from '@/db/flashcards';
import { localDay } from '@/db/localDay';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { ChapterAccess } from '@/features/fiqh/ChapterPage';
import { FlashcardCard } from '@/features/fiqh/exercises/FlashcardCard';
import { flashcardDeck } from '@/features/fiqh/exercises/flashcards';
import { isolate } from '@/lib/bidi';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';

import { type Answer, nextCardsIn, nextReview, type TodayPlan, todayPlan } from './schedule';
import { type FlashcardPlan, useFlashcardPlan } from './useFlashcardPlan';

/**
 * Know and Again stay in place when the next card appears, so the second touch of a double tap would
 * answer a card nobody has seen: answers this soon after a card appears are ignored.
 */
const ANSWER_GAP_MS = 400;

function leave() {
  if (router.canGoBack()) router.back();
  else router.dismissTo('/resources');
}

/**
 * Ends the sitting once, when the screen closes or the app goes to the background (the phone may close
 * it there): announces the saved answers and sends one event with the counts. Never per tap: every open
 * screen re-reads user data on an announcement. An answer saved after the screen closed (Back during
 * the save) ends its own sitting at once.
 */
function useSitting(): (choice: Answer) => void {
  const counts = useRef({ know: 0, again: 0 });
  const open = useRef(true);
  const end = useCallback(() => {
    const { know, again } = counts.current;
    if (know + again === 0) return;
    counts.current = { know: 0, again: 0 };
    notifyUserDataChanged();
    track('flashcards_reviewed', { know, again });
  }, []);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      end();
    };
  }, [end]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') end();
    });
    return () => subscription.remove();
  }, [end]);
  return useCallback(
    (choice: Answer) => {
      counts.current[choice] += 1;
      if (!open.current) end();
    },
    [end],
  );
}

/**
 * Today's pile, taken when the screen opens and again when the day turns while it stays open; each
 * answer is saved with the card's next due day.
 */
function Review({ data, chapter }: { data: FlashcardPlan; chapter?: FiqhChapter }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const db = useUserDb();
  const saved = useSitting();
  const [pile, setPile] = useState<{ day: string; plan: TodayPlan }>(() => ({
    day: data.today,
    plan: data.plan,
  }));
  // Holds this sitting's answers too: user data is re-read only when the screen closes.
  const [reviews] = useState(() => new Map(data.reviews.map((r) => [r.cardId, r])));
  const [index, setIndex] = useState(0);
  if (pile.day !== data.today) {
    setPile({ day: data.today, plan: todayPlan(data.decks, [...reviews.values()], data.today) });
    setIndex(0);
  }
  const [flipped, setFlipped] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const shownAt = useRef(0);
  const entry = pile.plan.queue[index];

  const answer = async (choice: Answer) => {
    const now = Date.now();
    if (!entry || busy.current || now - shownAt.current < ANSWER_GAP_MS) return;
    busy.current = true;
    const { card, chapter: cardChapter } = entry;
    const review = nextReview(
      reviews.get(card.id) ?? null,
      { id: card.id, chapter: cardChapter },
      choice,
      localDay(now),
    );
    try {
      await saveCardReview(db, review, now);
      reviews.set(card.id, review);
      saved(choice);
      setFailed(false);
      setFlipped(false);
      shownAt.current = Date.now();
      setIndex((i) => i + 1);
    } catch (error) {
      reportError(error, 'flashcards.save');
      setFailed(true);
    } finally {
      busy.current = false;
    }
  };

  if (!entry) {
    const nextIn = nextCardsIn(data.decks, [...reviews.values()], data.today) ?? 1;
    return (
      <View className="mt-4 items-center rounded-2xl border border-correct-line bg-correct-bg px-4 py-6">
        <AppText
          weight="semibold"
          size={18}
          className="text-correct-ink"
          accessibilityRole="header"
        >
          {t('flashcards.doneTitle')}
        </AppText>
        <AppText size={14} className="mt-1 text-center text-correct-ink">
          {nextIn > 1 ? t('flashcards.nextInDays', { count: nextIn }) : t('flashcards.doneBody')}
        </AppText>
        <View className="mt-4 self-stretch" style={{ gap: 10 }}>
          {chapter ? (
            <Button
              label={t('flashcards.practiseAll')}
              icon="cards"
              onPress={() =>
                router.push({
                  pathname: '/fiqh/[chapter]/exercise/[kind]',
                  params: { chapter, kind: 'flashcards' },
                })
              }
              block
            />
          ) : null}
          <Button label={t('common.back')} variant="secondary" onPress={leave} block />
        </View>
      </View>
    );
  }

  const done = pile.plan.done + index;
  const [card] = flashcardDeck([entry.card], language);
  return (
    <View className="mt-3">
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <View className="flex-1">
          <ProgressBar
            value={pile.plan.total > 0 ? done / pile.plan.total : 0}
            label={t('flashcards.title')}
            height={6}
          />
        </View>
        <AppText size={12} className="text-ink2">
          {t('flashcards.progress', { fraction: isolate(`${done} / ${pile.plan.total}`) })}
        </AppText>
      </View>
      {card ? (
        <FlashcardCard card={card} flipped={flipped} onFlip={() => setFlipped(!flipped)} />
      ) : null}
      <View className="mt-3 flex-row" style={{ gap: 10 }}>
        <View className="flex-1">
          <Button
            label={t('fiqh.exercise.again')}
            variant="secondary"
            size="lg"
            icon="refresh"
            onPress={() => void answer('again')}
            block
          />
        </View>
        <View className="flex-1">
          <Button
            label={t('fiqh.exercise.know')}
            size="lg"
            icon="check"
            onPress={() => void answer('know')}
            block
          />
        </View>
      </View>
      {failed ? (
        <AppText
          size={13}
          className="mt-2 text-center text-wrong-ink"
          accessibilityLiveRegion="polite"
        >
          {t('flashcards.saveError')}
        </AppText>
      ) : null}
    </View>
  );
}

function Plan({ chapter }: { chapter?: FiqhChapter }) {
  const state = useFlashcardPlan(chapter);
  return <QueryView state={state} render={(data) => <Review data={data} chapter={chapter} />} />;
}

/**
 * Resources' daily review (PLAN.md §8 Q10): today's cards from every open deck, or from one chapter
 * (`?chapter=`). Again brings a card back tomorrow; Know in 3, 7, then 21 days.
 */
export function FlashcardReviewScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ chapter?: string }>();
  const parsed = params.chapter === undefined ? null : FiqhChapterSchema.safeParse(params.chapter);
  const chapter = parsed?.success ? parsed.data : undefined;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title={t('flashcards.title')}
        subtitle={chapter ? t(`fiqh.chapters.${chapter}.name`) : t('flashcards.allDecks')}
        back={leave}
      />
      {parsed && !parsed.success ? (
        <StateView
          kind="error"
          title={t('fiqh.notFound')}
          body={t('fiqh.notFoundBody')}
          action={{ label: t('common.back'), onPress: leave }}
        />
      ) : chapter ? (
        <ChapterAccess chapter={chapter}>{(open) => <Plan chapter={open} />}</ChapterAccess>
      ) : (
        <Plan />
      )}
      <View style={{ height: 24 }} />
    </Screen>
  );
}
