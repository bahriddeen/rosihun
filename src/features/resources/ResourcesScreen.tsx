import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { PremiumTag, SoonTag } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import type { IconName } from '@/components/icons';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { StateView } from '@/components/StateView';
import { type ContentDb, getAccess, getResourcesTab, listFiqhItems } from '@/content/queries';
import { QueryView } from '@/content/QueryView';
import type { Access } from '@/content/schema/access';
import type { FiqhChapter, FiqhFlashcard } from '@/content/schema/fiqh';
import { useContentQuery } from '@/content/useContentQuery';
import { COVER_COLORS, FIQH_COLORS } from '@/theme/tokens';

import { markArabic } from '../fiqh/richText';
import { RichTextView } from '../practice/RichTextView';
import { canAccess, paywallHref } from '../premium/access';
import { usePremium } from '../premium/usePremium';
import { FIQH_ORDER } from '../tests/FiqhChapterList';
import { cardOfTheDay, type Deck } from './cardOfTheDay';

type ResourcesData = {
  access: Access;
  decks: { chapter: FiqhChapter; cards: FiqhFlashcard[] }[];
  tables: { chapter: FiqhChapter; count: number }[];
};

/** Everything the tab shows, in the design's chapter order (content/resources-tab.json). */
async function loadResources(db: ContentDb): Promise<ResourcesData> {
  const [tab, access] = await Promise.all([getResourcesTab(db), getAccess(db)]);
  const deckChapters = FIQH_ORDER.filter((chapter) =>
    tab.flashcardDecks.some((deck) => deck.chapter === chapter),
  );
  const decks = await Promise.all(
    deckChapters.map(async (chapter) => ({
      chapter,
      cards: await listFiqhItems(db, chapter, 'flashcard'),
    })),
  );
  const tables = FIQH_ORDER.map((chapter) => ({
    chapter,
    count: tab.tables.filter((table) => table.chapter === chapter).length,
  })).filter((entry) => entry.count > 0);
  return { access, decks, tables };
}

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
        className="absolute items-center justify-center border border-line-strong bg-surface"
        style={{ start: 8, top: 6, width: 80, height: 100, borderRadius: 12, gap: 2 }}
      >
        {/* «ʿilm», knowledge: the same decorative word in every language, as in the design. */}
        <ArabicText font="naskh" size={30} leading={1.3} className="text-primary">
          عِلْمٌ
        </ArabicText>
        <View className="bg-primary" style={{ width: 20, height: 2, borderRadius: 1, opacity: 0.45 }} />
      </View>
    </View>
  );
}

function Row({
  icon,
  color,
  title,
  subtitle,
  locked,
  last,
  onPress,
  label,
  testID,
}: {
  icon: IconName;
  color: string;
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
        className="items-center justify-center"
        style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: color }}
      >
        <Icon name={icon} size={20} color={COVER_COLORS.title} />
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

function Resources({ data }: { data: ResourcesData }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const premium = usePremium();
  const locked = (chapter: FiqhChapter) =>
    !canAccess(data.access, { kind: 'fiqh', chapter }, premium);
  const decks: Deck[] = data.decks.map((deck) => ({ ...deck, locked: locked(deck.chapter) }));
  const today = cardOfTheDay(decks, new Date());
  const totalCards = decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  const chapterName = (chapter: FiqhChapter) => t(`fiqh.chapters.${chapter}.name`);
  const arabic = language === 'ar';

  if (decks.length === 0 && data.tables.length === 0) return <StateView kind="empty" compact />;
  return (
    <>
      {decks.length > 0 ? (
        <View className="mt-4 flex-row items-center gap-4 rounded-[20px] border border-line bg-surface px-4 py-4">
          <CardStack />
          <View className="flex-1">
            <AppText weight="medium" size={13} className="text-primary">
              {t('resources.flashcards')}
            </AppText>
            <AppText weight="semibold" size={18} leading={1.3} className="mt-0.5 text-ink">
              {t('resources.flashcardsTitle', { count: totalCards, decks: decks.length })}
            </AppText>
            <View className="mt-3 flex-row">
              <SoonTag />
            </View>
            <AppText size={12} leading={1.4} className="mt-1.5 text-ink2">
              {t('resources.studySoon')}
            </AppText>
          </View>
        </View>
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
                testID="resources-deck"
                icon="cards"
                color={FIQH_COLORS[deck.chapter]}
                title={chapterName(deck.chapter)}
                subtitle={t('resources.deckCount', { count: deck.cards.length })}
                locked={deck.locked}
                last={i === decks.length - 1}
              />
            ))}
          </View>
        </>
      ) : null}

      {data.tables.length > 0 ? (
        <>
          <SectionHeader title={t('resources.tables')} />
          <View className="rounded-2xl border border-line bg-surface px-3.5">
            {data.tables.map(({ chapter, count }, i) => {
              const closed = locked(chapter);
              return (
                <Row
                  key={chapter}
                  icon="table"
                  color={FIQH_COLORS[chapter]}
                  title={chapterName(chapter)}
                  subtitle={t('resources.tablesCount', { count })}
                  locked={closed}
                  last={i === data.tables.length - 1}
                  label={t('resources.tableLabel', {
                    chapter: chapterName(chapter),
                    status: closed ? t('tags.premium') : t('tags.free'),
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
 * The Resources tab (Resources.dc.html): the flashcards (studying them comes in Phase 5), the card of
 * the day from the open decks, the decks, and each fiqh chapter's tables. The design's Dictionary and
 * Summaries stay hidden until there is content for them (PLAN.md §8 Q4).
 */
export function ResourcesScreen() {
  const { t } = useTranslation();
  const state = useContentQuery('resources', loadResources);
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
      <QueryView state={state} compact render={(data) => <Resources data={data} />} />
      <View style={{ height: 24 }} />
    </Screen>
  );
}
