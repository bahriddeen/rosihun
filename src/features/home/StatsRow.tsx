import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import { percentText, useUserStats } from '@/features/stats/useUserStats';
import type { ColorToken } from '@/theme/tokens';

/** Streak, questions solved, % correct (Home.dc.html), from the saved results. */
export function StatsRow() {
  const { t } = useTranslation();
  const state = useUserStats();
  const stats = state.status === 'ready' ? state.data : null;
  const items: { icon: IconName; tone: ColorToken; value: string; label: string }[] = [
    {
      icon: 'flame',
      tone: 'accent',
      value: String(stats?.streak ?? 0),
      label: t('home.streak'),
    },
    { icon: 'tests', tone: 'primary', value: String(stats?.solved ?? 0), label: t('home.solved') },
    {
      icon: 'target',
      tone: 'correctLine',
      value: percentText(stats?.percent ?? null),
      label: t('home.correct'),
    },
  ];
  return (
    <View className="flex-row" style={{ gap: 10, marginTop: 12 }}>
      {items.map((item) => (
        <View
          key={item.icon}
          accessible
          accessibilityLabel={`${item.value} ${item.label}`}
          className="flex-1 border border-line bg-surface"
          style={{ borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 }}
        >
          <View className="flex-row items-center" style={{ gap: 6 }}>
            <Icon name={item.icon} size={18} tone={item.tone} />
            <AppText weight="semibold" size={18} className="text-ink">
              {item.value}
            </AppText>
          </View>
          <AppText size={11} className="mt-0.5 text-ink2" numberOfLines={2}>
            {/* Non-breaking hyphens: a narrow phone wrapped "ketma-" / "ket" (R9); the spoken label keeps "-". */}
            {item.label.replaceAll('-', '\u2011')}
          </AppText>
        </View>
      ))}
    </View>
  );
}
