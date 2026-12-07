import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { getAccess } from '@/content/queries';
import { type FiqhChapter, FiqhChapterSchema } from '@/content/schema/fiqh';
import { useContentQuery } from '@/content/useContentQuery';

import { canAccess, paywallHref } from '../premium/access';
import { usePremium } from '../premium/usePremium';
import { ChapterHeader, type ChapterTab, leaveChapter } from './ChapterHeader';

/** A chapter's page, or instead of it: loading, an error, or a Premium chapter (locked → paywall). */
export function ChapterAccess({
  chapter,
  children,
}: {
  chapter: FiqhChapter;
  children: (chapter: FiqhChapter) => ReactNode;
}) {
  const { t } = useTranslation();
  const premium = usePremium();
  const access = useContentQuery('access', getAccess);
  if (access.status === 'loading') return <StateView kind="loading" />;
  if (access.status === 'error')
    return <StateView kind="error" action={{ label: t('common.retry'), onPress: access.retry }} />;
  if (!canAccess(access.data, { kind: 'fiqh', chapter }, premium))
    return (
      <StateView
        kind="locked"
        action={{
          label: t('book.seePremium'),
          onPress: () => router.push(paywallHref({ kind: 'fiqh', chapter })),
        }}
      />
    );
  return children(chapter);
}

/**
 * The frame of a fiqh chapter's pages: header and tabs, then the page — or the state instead of it:
 * an unknown chapter in a link, loading, an error, or a Premium chapter (locked).
 */
export function ChapterPage({
  active,
  children,
}: {
  active: ChapterTab;
  children: (chapter: FiqhChapter) => ReactNode;
}) {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ chapter?: string }>();
  const parsed = FiqhChapterSchema.safeParse(params.chapter);

  if (!parsed.success) {
    return (
      <Screen>
        <StateView
          kind="error"
          title={t('fiqh.notFound')}
          body={t('fiqh.notFoundBody')}
          action={{ label: t('common.back'), onPress: leaveChapter }}
        />
      </Screen>
    );
  }
  const chapter = parsed.data;
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ChapterHeader chapter={chapter} active={active} />
      <View className="flex-1">
        <ChapterAccess chapter={chapter}>{children}</ChapterAccess>
      </View>
    </SafeAreaView>
  );
}
