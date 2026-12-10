import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { PremiumTag } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import type { IconName } from '@/components/icons';
import { ProgressBar } from '@/components/ProgressBar';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { StateView } from '@/components/StateView';
import { type ContentDb, getAccess, getResourcesTab } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import type { Access } from '@/content/schema/access';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { type QueryState, useContentQuery } from '@/content/useContentQuery';
import { isolate } from '@/lib/bidi';
import type { ColorToken } from '@/theme/tokens';

import { markArabic } from '../fiqh/richText';
import { RichTextView } from '../practice/RichTextView';
import { nextCardsIn, type TodayPlan } from '../flashcards/schedule';
import { type FlashcardPlan, useFlashcardPlan } from '../flashcards/useFlashcardPlan';
import { canAccess, paywallHref } from '../premium/access';
import { usePremium } from '../premium/usePremium';
import { FIQH_ORDER } from '../tests/FiqhChapterList';
import { cardOfTheDay, type Deck } from './cardOfTheDay';

type TablesData = { access: Access; tables: { chapter: FiqhChapter; count: number }[] };

/** Each chapter's number of tables, in the design's chapter order (content/resources-tab.json). */
async function loadTables(db: ContentDb): Promise<TablesData> {
  const [tab, access] = await Promise.all([getResourcesTab(db), getAccess(db)]);
  const tables = FIQH_ORDER.map((chapter) => ({
    chapter,
    count: tab.tables.filter((table) => table.chapter === chapter).length,
  })).filter((entry) => entry.count > 0);
  return { access, tables };
}

/** Both reads together: loading until both are there, the first error otherwise. */
function both<A, B>(a: QueryState<A>, b: QueryState<B>): QueryState<[A, B]> {
  if (a.status === 'error') return a;
  if (b.status === 'error') return b;
  if (a.status === 'loading' || b.status === 'loading') return { status: 'loading' };
  return { status: 'ready', data: [a.data, b.data] };
}

/** The chapters' light icon squares (Resources.dc.html). */
const CHAPTER_TINT: Record<FiqhChapter, { box: string; tone: ColorToken }> = {
  zakat: { box: 'bg-primary-tint', tone: 'primary' },
  fasting: { box: 'bg-blue-tint', tone: 'blueInk' },
  najasat: { box: 'bg-red-tint', tone: 'redInk' },
};

/** The pile of cards on the flashcards card (Resources.dc.html); only a picture. */
function CardStack() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 96, height: 112 }}
    >
      <View
        className="absolute bg-surface2"
        style={{ start: 10, top: 6, width: 80, height: 100, borderRadius: 12, transform: [{ rotate: '8deg' }] }}
      />
      <View
        className="absolute border border-line bg-bg"
        style={{ start: 6, top: 4, width: 80, height: 100, borderRadius: 12, transform: [{ rotate: '-4deg' }] }}
      />
      <View
        className="absolute items-center justify-center border border-line bg-surface"
        style={{ start: 8, top: 6, width: 80, height: 100, borderRadius: 12, gap: 2 }}
      >
        {/* «ʿilm», knowledge: the same decorative word in every language, as in the design. */}
        <ArabicText
          font="naskh"
          size={30}
          leading={1.3}
          className="text-primary"
          maxFontSizeMultiplier={1}
        >
          {/* eslint-disable-next-line rosihun/no-hardcoded-ui-text -- decorative «ʿilm» on the card pile, the same in every language (design) */}
          عِلْمٌ
        </ArabicText>
        <View className="bg-primary" style={{ width: 20, height: 2, borderRadius: 1, opacity: 0.45 }} />
      </View>
    </View>
  );
}

function Row({
  icon,
  tint,
  title,
  subtitle,
  locked,
  last,
  onPress,
  label,
  testID,
}: {
  icon: IconName;
  tint: { box: string; tone: ColorToken };
  title: string;
  subtitle: string;
  locked: boolean;
  last: boolean;
  onPress?: () => void;
  label?: string;
  testID?: string;
}) {
  const body = (
    <>
      <View
        className={`items-center justify-center ${tint.box}`}
        style={{ width: 40, height: 40, borderRadius: 12 }}
      >
        <Icon name={icon} size={20} tone={tint.tone} />
      </View>
      <View className="flex-1 py-2">
        <AppText weight="medium" size={15} className="text-ink">
          {title}
        </AppText>
        <AppText size={12} className="mt-0.5 text-ink2">
          {subtitle}
        </AppText>
      </View>
      {locked ? (
        <View>
          <PremiumTag />
        </View>
      ) : null}
      {onPress ? <Icon name="chevron-end" size={16} tone="lineStrong" /> : null}
    </>
  );
  const className = `flex-row items-center gap-3 ${last ? '' : 'border-b border-line'}`;
  const style = { minHeight: 64 };
  return onPress && label ? (
    <Tap label={label} onPress={onPress} className={className} style={style} testID={testID}>
      {body}
    </Tap>
  ) : (
    <View className={className} style={style} testID={testID}>
      {body}
    </View>
  );
}

/** The flashcards card (Resources.dc.html): today's count and progress, and Start / Continue. */
function TodayCard({ plan, decks, nextIn }: { plan: TodayPlan; decks: Deck[]; nextIn: number }) {
  const { t } = useTranslation();
  const open = decks.filter((deck) => !deck.locked);
  const left = plan.queue.length;
  const totalCards = decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  const title =
    left > 0
      ? t('resources.reviewToday', { count: left })
      : open.length > 0
        ? t('resources.reviewDone')
        : t('resources.flashcardsTitle', { count: totalCards, decks: decks.length });
  const action = left > 0 ? (plan.done > 0 ? t('resources.continue') : t('resources.start')) : null;
  const body = (
    <>
      <CardStack />
      <View className="flex-1">
        <AppText weight="medium" size={13} className="text-primary">
          {t('resources.flashcards')}
        </AppText>
        <AppText weight="semibold" size={18} leading={1.3} className="mt-0.5 text-ink">
          {title}
        </AppText>
        {plan.total > 0 ? (
          <View className="mt-2.5 flex-row items-center" style={{ gap: 8 }}>
            <View className="flex-1">
              <ProgressBar value={plan.done / plan.total} label={title} />
            </View>
            <AppText size={12} className="text-ink2">
              {isolate(`${plan.done} / ${plan.total}`)}
            </AppText>
          </View>
        ) : null}
        {action ? (
          <View className="mt-3 flex-row">
            <View
              className="flex-row items-center rounded-full bg-primary px-4"
              style={{ minHeight: 36, gap: 6 }}
            >
              <AppText weight="semibold" size={14} className="text-on-primary">
                {action}
              </AppText>
              <Icon name="arrow-end" size={16} tone="onPrimary" />
            </View>
          </View>
        ) : open.length > 0 ? (
          <AppText size={12} leading={1.4} className="mt-1.5 text-ink2">
            {nextIn > 1 ? t('flashcards.nextInDays', { count: nextIn }) : t('resources.reviewDoneBody')}
          </AppText>
        ) : null}
      </View>
    </>
  );
  const className =
    'mt-4 flex-row items-center gap-4 rounded-[20px] border border-line bg-surface px-4 py-4';
  return action ? (
    <Tap
      testID="resources-flashcards"
      label={`${title}, ${action}`}
      onPress={() => router.push('/flashcards')}
      className={className}
    >
      {body}
    </Tap>
  ) : (
    <View testID="resources-flashcards" className={className}>
      {body}
    </View>
  );
}

function Resources({ flashcards, tables }: { flashcards: FlashcardPlan; tables: TablesData }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const premium = usePremium();
  const { decks, plan } = flashcards;
  const locked = (chapter: FiqhChapter) =>
    !canAccess(tables.access, { kind: 'fiqh', chapter }, premium);
  const today = cardOfTheDay(decks, new Date());
  const chapterName = (chapter: FiqhChapter) => t(`fiqh.chapters.${chapter}.name`);
  const arabic = language === 'ar';
  const status = (closed: boolean) => (closed ? t('tags.premium') : t('tags.free'));
  const deckLine = (deck: Deck) => {
    const count = t('resources.deckCount', { count: deck.cards.length });
    if (deck.locked) return count;
    const left = plan.queue.filter((entry) => entry.chapter === deck.chapter).length;
    return `${count} · ${left > 0 ? t('resources.deckToday', { count: left }) : t('resources.deckDone')}`;
  };

  if (decks.length === 0 && tables.tables.length === 0) return <StateView kind="empty" compact />;
  return (
    <>
      {decks.length > 0 ? (
        <TodayCard
          plan={plan}
          decks={decks}
          nextIn={nextCardsIn(decks, flashcards.reviews, flashcards.today) ?? 1}
        />
      ) : null}

      {today ? (
        <View className="mt-3 rounded-2xl bg-surface2 px-4 py-3.5">
          <AppText weight="medium" size={12} className="text-accent-ink">
            {t('resources.cardOfDay')}
          </AppText>
          <AppText size={12} className="mt-0.5 text-ink2">
            {`${chapterName(today.chapter)} · ${today.card.topic[language]}`}
          </AppText>
          <View className="mt-1.5">
            <RichTextView
              text={markArabic(today.card.front[language])}
              size={15}
              weight="semibold"
              naskh={arabic}
            />
          </View>
          <View className="mt-1">
            <RichTextView
              text={markArabic(today.card.back[language])}
              size={13}
              leading={1.4}
              naskh={arabic}
              className="text-ink2"
            />
          </View>
        </View>
      ) : null}

      {decks.length > 0 ? (
        <>
          <SectionHeader title={t('resources.decks')} />
          <View className="rounded-2xl border border-line bg-surface px-3.5">
            {decks.map((deck, i) => (
              <Row
                key={deck.chapter}
                icon="cards"
                tint={CHAPTER_TINT[deck.chapter]}
                title={chapterName(deck.chapter)}
                subtitle={deckLine(deck)}
                locked={deck.locked}
                last={i === decks.length - 1}
                label={t('resources.deckLabel', {
                  chapter: chapterName(deck.chapter),
                  status: status(deck.locked),
                  details: deckLine(deck),
                })}
                onPress={() =>
                  deck.locked
                    ? router.push(paywallHref({ kind: 'fiqh', chapter: deck.chapter }))
                    : router.push({ pathname: '/flashcards', params: { chapter: deck.chapter } })
                }
              />
            ))}
          </View>
        </>
      ) : null}

      {tables.tables.length > 0 ? (
        <>
          <SectionHeader title={t('resources.tables')} />
          <View className="rounded-2xl border border-line bg-surface px-3.5">
            {tables.tables.map(({ chapter, count }, i) => {
              const closed = locked(chapter);
              return (
                <Row
                  key={chapter}
                  icon="table"
                  tint={CHAPTER_TINT[chapter]}
                  title={chapterName(chapter)}
                  subtitle={t('resources.tablesCount', { count })}
                  locked={closed}
                  last={i === tables.tables.length - 1}
                  label={t('resources.tableLabel', {
                    chapter: chapterName(chapter),
                    status: status(closed),
                    details: t('resources.tablesCount', { count }),
                  })}
                  onPress={() =>
                    closed
                      ? router.push(paywallHref({ kind: 'fiqh', chapter }))
                      : router.push({ pathname: '/fiqh/[chapter]/tables', params: { chapter } })
                  }
                />
              );
            })}
          </View>
        </>
      ) : null}
    </>
  );
}

/**
 * The Resources tab (Resources.dc.html): today's flashcards ("Review N today", PLAN.md §8 Q10), the
 * card of the day from the open decks, the decks, and each fiqh chapter's tables. The design's
 * Dictionary and Summaries stay hidden until there is content for them (PLAN.md §8 Q4).
 */
export function ResourcesScreen() {
  const { t } = useTranslation();
  const tables = useContentQuery('resources-tables', loadTables);
  const flashcards = useFlashcardPlan();
  return (
    <Screen>
      <ScreenHeader
        large
        title={t('tabs.resources')}
        actions={
          <IconButton
            icon="search"
            label={t('resources.search')}
            variant="outline"
            onPress={() => router.push('/search')}
          />
        }
      />
      <AppText size={14} className="mt-0.5 text-ink2">
        {t('resources.intro')}
      </AppText>
      <QueryView
        state={both(flashcards, tables)}
        compact
        render={([plan, tableData]) => <Resources flashcards={plan} tables={tableData} />}
      />
      <View style={{ height: 24 }} />
    </Screen>
  );
}
