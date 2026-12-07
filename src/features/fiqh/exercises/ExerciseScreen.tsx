import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { StateView } from '@/components/StateView';
import { listFiqhItems } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';
import { useContentQuery } from '@/content/useContentQuery';

import { leaveChapter } from '../ChapterHeader';
import { ChapterAccess } from '../ChapterPage';
import { type ExerciseKind, exercisesOf, isExerciseKind } from './data';
import { CompetitionExercise } from './CompetitionExercise';
import { flashcardDeck } from './flashcards';
import { FlashcardsExercise } from './FlashcardsExercise';
import { matchingSets } from './matching';
import { MatchingExercise } from './MatchingExercise';
import { RulingsExercise } from './RulingsExercise';
import { sortingSets } from './sorting';
import { SortingExercise } from './SortingExercise';
import { TrueFalseExercise } from './TrueFalseExercise';
import { WorkshopExercise } from './WorkshopExercise';

/** The written true / false list (Zakat, Najasat; Fasting has none, and plays from its questions). */
function TrueFalse({ chapter }: { chapter: FiqhChapter }) {
  const state = useContentQuery(`fiqh:truefalse:${chapter}`, (db) =>
    listFiqhItems(db, chapter, 'truefalse'),
  );
  return (
    <QueryView
      state={state}
      render={(bank) => <TrueFalseExercise chapter={chapter} bank={bank} />}
    />
  );
}

/** The chapter's memory cards from content.db. */
function Flashcards({ chapter }: { chapter: FiqhChapter }) {
  const language = useUiLanguage();
  const state = useContentQuery(`fiqh:flashcards:${chapter}`, (db) =>
    listFiqhItems(db, chapter, 'flashcard'),
  );
  return (
    <QueryView
      state={state}
      render={(cards) => {
        const deck = flashcardDeck(cards, language);
        return deck.length > 0 ? (
          <FlashcardsExercise chapter={chapter} deck={deck} />
        ) : (
          <NoMaterial />
        );
      }}
    />
  );
}

function NoMaterial() {
  const { t } = useTranslation();
  return <StateView kind="empty" title={t('fiqh.exercise.empty')} />;
}

/** The chapter's matching pairs from content.db, grouped into sets (a set needs two pairs). */
function Matching({ chapter }: { chapter: FiqhChapter }) {
  const language = useUiLanguage();
  const state = useContentQuery(`fiqh:matching:${chapter}`, (db) =>
    listFiqhItems(db, chapter, 'matching'),
  );
  return (
    <QueryView
      state={state}
      render={(pairs) => {
        const sets = matchingSets(pairs, language).filter((set) => set.pairs.length > 1);
        return sets.length > 0 ? (
          <MatchingExercise chapter={chapter} sets={sets} />
        ) : (
          <NoMaterial />
        );
      }}
    />
  );
}

/** The chapter's sorting items from content.db, grouped into sets (a set needs two groups). */
function Sorting({ chapter }: { chapter: FiqhChapter }) {
  const language = useUiLanguage();
  const state = useContentQuery(`fiqh:sorting:${chapter}`, (db) =>
    listFiqhItems(db, chapter, 'sorting'),
  );
  return (
    <QueryView
      state={state}
      render={(items) => {
        const sets = sortingSets(items, language).filter((set) => set.bins.length > 1);
        return sets.length > 0 ? <SortingExercise chapter={chapter} sets={sets} /> : <NoMaterial />;
      }}
    />
  );
}

function Exercise({ chapter, kind }: { chapter: FiqhChapter; kind: ExerciseKind }) {
  switch (kind) {
    case 'workshop':
      // Najasat has no workshop (exercisesOf never lists it there).
      return chapter === 'najasat' ? null : <WorkshopExercise chapter={chapter} />;
    case 'rulings':
      return <RulingsExercise />;
    case 'matching':
      return <Matching chapter={chapter} />;
    case 'sorting':
      return <Sorting chapter={chapter} />;
    case 'truefalse':
      return <TrueFalse chapter={chapter} />;
    case 'flashcards':
      return <Flashcards chapter={chapter} />;
    case 'competition':
      return <CompetitionExercise chapter={chapter} />;
  }
}

/** The exercise's header (QExHead.dc.html): back to the exercises, "Zakot bobi · Maşqlar", the name. */
function Header({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-1 border-b border-line px-2 pb-2 pt-3">
      <IconButton icon="back" label={t('common.back')} onPress={onBack} />
      <View className="flex-1">
        <AppText size={12} className="text-ink2" numberOfLines={1}>
          {subtitle}
        </AppText>
        <AppText accessibilityRole="header" weight="semibold" size={18} className="text-ink">
          {title}
        </AppText>
      </View>
    </View>
  );
}

/** One fiqh exercise: the workshop, the rulings table… (Q-Hisob, Q-Hukm and the rest). */
export function ExerciseScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ chapter?: string; kind?: string }>();
  const parsed = FiqhChapterSchema.safeParse(params.chapter);
  const chapter = parsed.success ? parsed.data : null;
  const kind =
    chapter && isExerciseKind(params.kind) && exercisesOf(chapter).includes(params.kind)
      ? params.kind
      : null;
  const back = () => {
    if (router.canGoBack()) router.back();
    else if (chapter)
      router.dismissTo({ pathname: '/fiqh/[chapter]/exercises', params: { chapter } });
    else leaveChapter();
  };

  let body: ReactNode;
  if (chapter === null || kind === null)
    body = (
      <StateView
        kind="error"
        title={t('fiqh.exercise.notFound')}
        body={t('fiqh.notFoundBody')}
        action={{ label: t('common.back'), onPress: back }}
      />
    );
  else
    body = (
      <ChapterAccess chapter={chapter}>
        {(open) => <Exercise chapter={open} kind={kind} />}
      </ChapterAccess>
    );

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <Header
        title={kind ? t(`fiqh.exercises.${kind}`) : t('fiqh.tabs.exercises')}
        subtitle={
          chapter
            ? t('fiqh.exercise.subtitle', { chapter: t(`fiqh.chapters.${chapter}.name`) })
            : ''
        }
        onBack={back}
      />
      <View className="flex-1">{body}</View>
    </SafeAreaView>
  );
}
