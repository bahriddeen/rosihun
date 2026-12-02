import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PremiumTag, SoonTag } from '@/components/Chip';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { type StateKind, StateView } from '@/components/StateView';
import { ContentErrorScreen } from '@/content/ContentErrorScreen';
import { isProductionBuild } from '@/lib/sentry';

const KINDS: readonly StateKind[] = ['loading', 'empty', 'error', 'offline', 'locked', 'soon'];
const nothing = () => undefined;

/**
 * Test builds only: every screen state in the current language and theme, for the owner's screenshots
 * (AGENTS.md rule 4: loading, empty, error, offline, locked; plus "soon").
 */
export function StatesPreviewScreen() {
  const { t } = useTranslation();
  if (isProductionBuild()) return <Redirect href="/" />;
  const action = (kind: StateKind) =>
    kind === 'error' || kind === 'offline'
      ? { label: t('common.retry'), onPress: nothing }
      : kind === 'locked'
        ? { label: t('book.seePremium'), onPress: nothing }
        : undefined;
  return (
    <Screen>
      <ScreenHeader title={t('profile.statesPreview')} />
      <AppText size={14} className="mt-1 text-ink2">
        {t('dev.intro')}
      </AppText>

      <SectionHeader title={t('dev.states')} />
      <View className="gap-3">
        {KINDS.map((kind) => (
          <View key={kind} className="rounded-2xl border border-line bg-surface py-2">
            <StateView kind={kind} compact action={action(kind)} />
          </View>
        ))}
      </View>

      <SectionHeader title={t('dev.contentError')} />
      <View className="overflow-hidden rounded-2xl border border-line" style={{ height: 340 }}>
        <ContentErrorScreen onRetry={nothing} />
      </View>

      <SectionHeader title={t('dev.rows')} />
      <View className="mb-6 rounded-2xl border border-line bg-surface px-3">
        <ListRow
          title={t('dev.lockedRow')}
          icon="lock"
          iconTone={{ bg: 'bg-neutral-bg', fg: 'neutralInk' }}
          trailing={<PremiumTag />}
          separator
        />
        <ListRow
          title={t('dev.soonRow')}
          icon="clock"
          iconTone={{ bg: 'bg-primary-tint', fg: 'primary' }}
          trailing={<SoonTag />}
        />
      </View>
    </Screen>
  );
}
