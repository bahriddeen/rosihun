import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { LogoMark, Wordmark } from '@/components/Logo';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { QueryView } from '@/content/QueryView';
import type { ReadingSummary } from '@/db/progress';
import { useLayout } from '@/lib/layout';

import type { LibraryBook } from '../library/library';
import { useLibrary } from '../library/useLibrary';
import { useReadingSummary } from '../library/useReadingSummary';
import { usePremium } from '../premium/usePremium';
import { BooksGrid, BooksRow } from './BooksRow';
import { ContinueCard } from './ContinueCard';
import { continueTarget } from './home';
import { QuickActions } from './QuickActions';
import { StatsRow } from './StatsRow';
import { useMistakes } from './useMistakes';
import { WeeklyGoalCard } from './WeeklyGoalCard';

function PremiumChip({ large = false }: { large?: boolean }) {
  const { t } = useTranslation();
  return (
    <Tap
      label={t('tags.premium')}
      onPress={() => router.push('/paywall')}
      className="flex-row items-center bg-surface2"
      style={{
        height: large ? 46 : 36,
        paddingHorizontal: large ? 16 : 12,
        borderRadius: large ? 23 : 18,
        gap: 6,
      }}
    >
      <Icon name="crown" size={16} tone="accentInk" />
      <AppText weight="semibold" size={large ? 14 : 13} className="text-accent-ink">
        {t('tags.premium')}
      </AppText>
    </Tap>
  );
}

function Greeting({ large = false }: { large?: boolean }) {
  const { t } = useTranslation();
  return (
    <View>
      <AppText size={large ? 15 : 14} className="text-ink2">
        {t('home.greeting')}
      </AppText>
      <AppText
        accessibilityRole="header"
        weight="semibold"
        size={large ? 26 : 22}
        leading={1.2}
        className="mt-0.5 text-ink"
      >
        {t('home.headline')}
      </AppText>
    </View>
  );
}

/**
 * The test card (Home.dc.html): "choose topics and start" before the first test; afterwards it offers
 * to review the questions last answered wrong, or says there are none.
 */
function TopicTestCard() {
  const { t } = useTranslation();
  const mistakes = useMistakes();
  const review = mistakes.attempted;
  const sub = !review
    ? t('home.topicTestStart')
    : mistakes.count > 0
      ? t('home.mistakesReview', { count: mistakes.count })
      : t('home.noMistakes');
  const pressable = !review || mistakes.count > 0;
  return (
    <Card
      tone="tint"
      onPress={pressable ? (review ? mistakes.start : () => router.push('/tests')) : undefined}
      label={pressable ? `${t('home.topicTest')}, ${sub}` : undefined}
      style={{ marginTop: 12 }}
    >
      <View className="flex-row items-center" style={{ gap: 14 }}>
        <View
          className="items-center justify-center bg-surface"
          style={{ width: 48, height: 48, borderRadius: 14 }}
        >
          <Icon name={review ? 'refresh' : 'tests'} size={24} tone="primary" />
        </View>
        <View className="flex-1">
          <AppText weight="semibold" size={16} className="text-primary">
            {t('home.topicTest')}
          </AppText>
          <AppText size={13} className="mt-0.5 text-ink2">
            {sub}
          </AppText>
        </View>
        {pressable ? <Icon name="arrow-end" size={20} tone="primary" /> : null}
      </View>
    </Card>
  );
}

function BooksHeader({ library, phone }: { library: readonly LibraryBook[]; phone: boolean }) {
  const { t } = useTranslation();
  const free = library.filter((b) => b.tier === 'free').length;
  return (
    <View className="flex-row items-baseline justify-between" style={{ marginTop: phone ? 22 : 0 }}>
      <AppText
        accessibilityRole="header"
        weight="semibold"
        size={phone ? 18 : 19}
        className="text-ink"
      >
        {t('home.books')}
      </AppText>
      {phone ? (
        <Tap label={t('home.seeAll')} role="link" onPress={() => router.push('/library')}>
          <AppText weight="semibold" size={14} className="text-primary">
            {t('home.seeAll')}
          </AppText>
        </Tap>
      ) : (
        <AppText size={13} className="text-ink2">
          {t('home.booksSummary', { free, premium: library.length - free })}
        </AppText>
      )}
    </View>
  );
}

type HomeProps = { library: LibraryBook[]; summary: ReadingSummary };

function PhoneHome({ library, summary }: HomeProps) {
  const { t } = useTranslation();
  const premium = usePremium();
  const target = continueTarget(library, summary);
  return (
    <Screen>
      <View className="flex-row items-center justify-between" style={{ height: 44, marginTop: 16 }}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('common.appName')}
          className="flex-row items-center"
          style={{ gap: 8 }}
        >
          <LogoMark size={30} />
          <Wordmark script="latin" height={15} />
        </View>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          {premium ? null : <PremiumChip />}
          <IconButton
            icon="search"
            label={t('home.searchLabel')}
            variant="outline"
            onPress={() => router.push('/search')}
          />
        </View>
      </View>
      <View style={{ marginTop: 20 }}>
        <Greeting />
      </View>
      <ContinueCard target={target} book={library.find((b) => b.book.id === target.bookId)} />
      <StatsRow />
      <TopicTestCard />
      <BooksHeader library={library} phone />
      <BooksRow library={library} summary={summary} />
    </Screen>
  );
}

function TabletHome({ library, summary }: HomeProps) {
  const { t } = useTranslation();
  const { wide } = useLayout();
  const premium = usePremium();
  const target = continueTarget(library, summary);
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView contentContainerStyle={{ paddingVertical: 30, paddingHorizontal: 40, gap: 24 }}>
        <View className="flex-row items-center justify-between" style={{ gap: 16 }}>
          <View style={{ flexShrink: 1 }}>
            <Greeting large />
          </View>
          <View className="flex-row items-center" style={{ gap: 10 }}>
            <Tap
              label={t('home.searchLabel')}
              onPress={() => router.push('/search')}
              className="flex-row items-center border border-line bg-surface"
              style={{
                width: wide ? 300 : 220,
                height: 46,
                borderRadius: 14,
                paddingHorizontal: 14,
                gap: 10,
              }}
            >
              <Icon name="search" size={20} tone="ink2" />
              <AppText size={15} className="text-ink2" numberOfLines={1}>
                {t('home.searchPlaceholder')}
              </AppText>
            </Tap>
            {premium ? null : <PremiumChip large />}
          </View>
        </View>
        {/* Side by side in landscape (Tab-Home.dc.html); stacked in portrait, where they would not fit. */}
        <View style={{ gap: 20, flexDirection: wide ? 'row' : 'column' }}>
          <View style={wide ? { flex: 1.7 } : undefined}>
            <ContinueCard
              target={target}
              book={library.find((b) => b.book.id === target.bookId)}
              large
            />
          </View>
          <View style={wide ? { flex: 1 } : undefined}>
            <WeeklyGoalCard />
          </View>
        </View>
        <Card padding={20} style={{ borderRadius: 24, paddingHorizontal: 22 }}>
          <BooksHeader library={library} phone={false} />
          <BooksGrid library={library} summary={summary} />
        </Card>
        <QuickActions />
      </ScrollView>
    </SafeAreaView>
  );
}

/** Home (Home.dc.html on phones, Tab-Home.dc.html on tablets, AR-Home.dc.html in Arabic). */
export function HomeScreen() {
  const { kind } = useLayout();
  const library = useLibrary();
  const summary = useReadingSummary();
  return (
    <QueryView
      state={library}
      render={(books) => (
        <QueryView
          state={summary}
          render={(reading) =>
            kind === 'tablet' ? (
              <TabletHome library={books} summary={reading} />
            ) : (
              <PhoneHome library={books} summary={reading} />
            )
          }
        />
      )}
    />
  );
}
