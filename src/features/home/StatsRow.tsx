import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import type { ColorToken } from '@/theme/tokens';

/** Results are not saved before Phase 4, so the numbers start empty. */
const STATS: {
  icon: IconName;
  tone: ColorToken;
  value: string;
  labelKey: 'home.streak' | 'home.solved' | 'home.correct';
}[] = [
  { icon: 'flame', tone: 'accent', value: '0', labelKey: 'home.streak' },
  { icon: 'tests', tone: 'primary', value: '0', labelKey: 'home.solved' },
  { icon: 'target', tone: 'correctLine', value: '—', labelKey: 'home.correct' },
];

/** Streak, questions solved, % correct (Home.dc.html). */
export function StatsRow() {
  const { t } = useTranslation();
  return (
    <View style={{ marginTop: 12 }}>
      <View className="flex-row" style={{ gap: 10 }}>
        {STATS.map((stat) => (
          <View
            key={stat.labelKey}
            className="flex-1 border border-line bg-surface"
            style={{ borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 }}
          >
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Icon name={stat.icon} size={18} tone={stat.tone} />
              <AppText weight="semibold" size={18} className="text-ink">
                {stat.value}
              </AppText>
            </View>
            <AppText size={11} className="mt-0.5 text-ink2" numberOfLines={2}>
              {t(stat.labelKey)}
            </AppText>
          </View>
        ))}
      </View>
      <AppText size={12} className="mt-1.5 text-ink2">
        {t('home.statsSoon')}
      </AppText>
    </View>
  );
}
