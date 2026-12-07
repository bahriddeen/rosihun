import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Chip, FreeTag, PremiumTag } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import type { Access } from '@/content/schema/access';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { bestAttempt } from '@/db/attempts';
import { useUserQuery } from '@/db/userQuery';
import { useLayout } from '@/lib/layout';
import { COVER_COLORS, FIQH_COLORS } from '@/theme/tokens';

import { testCategories } from '../fiqh/questions';
import { canAccess, paywallHref } from '../premium/access';
import { percentText } from '../stats/useUserStats';

/** The design's order (Q-Boblar.dc.html) and each chapter's Arabic name. */
export const FIQH_ORDER: readonly FiqhChapter[] = ['zakat', 'fasting', 'najasat'];
export const FIQH_ARABIC: Record<FiqhChapter, string> = {
  zakat: 'الزكاة',
  fasting: 'الصوم',
  najasat: 'النجاسات',
};

/** The Fiqh chapters tab: one card per chapter with its test topics; locked chapters open the paywall. */
export function FiqhChapterList({ access, premium }: { access: Access; premium: boolean }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const { kind } = useLayout();
  const tablet = kind === 'tablet';
  const bests = useUserQuery('fiqh:best', async (db) => {
    const found = await Promise.all(
      FIQH_ORDER.map((chapter) => bestAttempt(db, { kind: 'fiqh', chapter })),
    );
    return new Map(FIQH_ORDER.map((chapter, i) => [chapter, found[i]?.percent ?? null]));
  });
  return (
    <View>
      <AppText size={14} className="text-ink2" style={{ marginTop: 14, lineHeight: 21 }}>
        {t('tests.fiqhIntro')}
      </AppText>
      <View
        className={tablet ? 'flex-row flex-wrap' : undefined}
        style={{ gap: 12, marginTop: 12 }}
      >
        {FIQH_ORDER.map((chapter) => {
          const open = canAccess(access, { kind: 'fiqh', chapter }, premium);
          const name = t(`fiqh.chapters.${chapter}.name`);
          const meta = t(`fiqh.chapters.${chapter}.meta`, {
            count: testCategories(chapter, language).length,
          });
          const best = bests.status === 'ready' ? (bests.data.get(chapter) ?? null) : null;
          const progress =
            best === null ? t('tests.notStarted') : t('fiqh.best', { value: percentText(best) });
          return (
            <Tap
              key={chapter}
              label={open ? `${name}, ${meta}, ${progress}` : t('tests.fiqhLocked', { name })}
              onPress={() =>
                open
                  ? router.push({ pathname: '/fiqh/[chapter]', params: { chapter } })
                  : router.push(paywallHref({ kind: 'fiqh', chapter }))
              }
              className="border border-line bg-surface"
              style={{
                borderRadius: 20,
                padding: 16,
                flexBasis: tablet ? 300 : undefined,
                flexGrow: 1,
              }}
            >
              <View className="flex-row items-center" style={{ gap: 14 }}>
                <View
                  className="items-center justify-center"
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: FIQH_COLORS[chapter],
                  }}
                >
                  <ArabicText
                    font="naskh"
                    weight="bold"
                    size={chapter === 'najasat' ? 14 : 18}
                    leading={1.4}
                    style={{ color: COVER_COLORS.title, textAlign: 'center' }}
                    maxFontSizeMultiplier={1}
                  >
                    {FIQH_ARABIC[chapter]}
                  </ArabicText>
                </View>
                <View className="flex-1">
                  <AppText weight="semibold" size={17} className="text-ink">
                    {name}
                  </AppText>
                  <AppText size={13} className="mt-0.5 text-ink2">
                    {meta}
                  </AppText>
                </View>
                <Icon
                  name={open ? 'chevron-end' : 'lock'}
                  size={20}
                  tone={open ? 'ink2' : 'accentInk'}
                />
              </View>
              <View className="flex-row items-center" style={{ gap: 10, marginTop: 14 }}>
                <View className="flex-1">
                  <ProgressBar value={(best ?? 0) / 100} label={progress} height={6} />
                </View>
                <AppText size={12} className="text-ink2">
                  {progress}
                </AppText>
              </View>
              <View className="flex-row flex-wrap items-center" style={{ gap: 6, marginTop: 12 }}>
                {access.fiqh[chapter] === 'free' ? <FreeTag /> : <PremiumTag />}
                <Chip label={t('tests.fiqhTest')} icon="chapter-test" />
                <Chip label={t('tests.fiqhExercises')} icon="exercises" />
                <Chip label={t('tests.fiqhTables')} icon="table" />
              </View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
