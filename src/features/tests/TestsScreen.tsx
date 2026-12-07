import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PillTabs } from '@/components/PillTabs';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { getAccess, listTopics } from '@/content/queries';
import type { Access } from '@/content/schema/access';
import type { Topic } from '@/content/schema/tests';
import { QueryView } from '@/content/QueryView';
import { useContentQuery } from '@/content/useContentQuery';
import { useLayout } from '@/lib/layout';

import { canAccess } from '../premium/access';
import { usePremium } from '../premium/usePremium';
import { BuilderPhoneBody, BuilderPhoneFooter } from './BuilderPhone';
import { BuilderTablet } from './BuilderTablet';
import { FiqhChapterList } from './FiqhChapterList';
import { useBuilder } from './useBuilder';

type Tab = 'books' | 'fiqh';
type Params = { tab?: string; volume?: string; topic?: string };

function Header({ tab, large }: { tab: Tab; large: boolean }) {
  const { t } = useTranslation();
  return (
    <View>
      <AppText
        accessibilityRole="header"
        weight="semibold"
        size={large ? 26 : 24}
        className="text-ink"
        style={{ marginTop: large ? 0 : 16 }}
      >
        {t('tests.title')}
      </AppText>
      <View style={{ marginTop: 8, maxWidth: large ? 420 : undefined }}>
        <PillTabs
          label={t('tests.tabsLabel')}
          value={tab}
          onChange={(next) => router.setParams({ tab: next === 'fiqh' ? 'fiqh' : undefined })}
          tabs={[
            { value: 'books', label: t('tests.tabBooks') },
            { value: 'fiqh', label: t('tests.tabFiqh') },
          ]}
        />
      </View>
    </View>
  );
}

function Builder({
  topics,
  access,
  params,
  tab,
}: {
  topics: Topic[];
  access: Access;
  params: Params;
  tab: Tab;
}) {
  const premium = usePremium();
  const { kind } = useLayout();
  const isOpen = (volume: number) =>
    canAccess(access, { kind: 'volume', volume: volume as 1 | 2 | 3 | 4 }, premium);
  const builder = useBuilder(topics, params, isOpen);
  const { t } = useTranslation();
  if (builder.failed && tab === 'books') {
    return (
      <StateView
        kind="error"
        action={{ label: t('common.retry'), onPress: builder.dismissError }}
      />
    );
  }
  if (kind === 'tablet') {
    return (
      <SafeAreaView edges={['top']} className="flex-1 bg-bg">
        <View
          className="flex-1"
          style={{ paddingHorizontal: 32, paddingTop: 24, paddingBottom: 20 }}
        >
          <Header tab={tab} large />
          {tab === 'fiqh' ? (
            <ScrollView>
              <FiqhChapterList access={access} premium={premium} />
            </ScrollView>
          ) : (
            <BuilderTablet topics={topics} builder={builder} isOpen={isOpen} />
          )}
        </View>
      </SafeAreaView>
    );
  }
  return (
    <Screen footer={tab === 'books' ? <BuilderPhoneFooter builder={builder} /> : undefined}>
      <Header tab={tab} large={false} />
      {tab === 'fiqh' ? (
        <View style={{ paddingBottom: 24 }}>
          <FiqhChapterList access={access} premium={premium} />
        </View>
      ) : (
        <BuilderPhoneBody topics={topics} builder={builder} isOpen={isOpen} />
      )}
    </Screen>
  );
}

/** The Tests tab: the Quduri test builder and the fiqh chapters (TestBuilder.dc.html, Q-Boblar.dc.html). */
export function TestsScreen() {
  const params = useLocalSearchParams<Params>();
  const tab: Tab = params.tab === 'fiqh' ? 'fiqh' : 'books';
  const state = useContentQuery('tests:builder', async (db) => {
    const [topics, access] = await Promise.all([listTopics(db), getAccess(db)]);
    return { topics, access };
  });
  return (
    <QueryView
      state={state}
      render={({ topics, access }) => (
        // A new link (a lesson's question chip) starts the builder again with its choice.
        <Builder
          key={`${params.topic ?? ''}|${params.volume ?? ''}`}
          topics={topics}
          access={access}
          params={params}
          tab={tab}
        />
      )}
    />
  );
}
