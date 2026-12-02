import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { SoonTag } from '@/components/Chip';

const GOAL_DAYS = 5;

/** Tablet: the weekly goal (Tab-Home.dc.html). Days and results are tracked from Phase 4; shown empty until then. */
export function WeeklyGoalCard() {
  const { t } = useTranslation();
  const days = t('home.weekdays').split(',');
  const totals = [
    { value: '0', label: t('home.solved') },
    { value: '—', label: t('home.correct') },
    { value: '0', label: t('home.lessonsRead') },
  ];
  return (
    <Card padding={20} style={{ borderRadius: 24, flexGrow: 1 }}>
      <View className="flex-row items-start justify-between" style={{ gap: 12 }}>
        <View>
          <AppText size={13} className="text-ink2">
            {t('home.weeklyGoal')}
          </AppText>
          <AppText weight="semibold" size={22} className="mt-0.5 text-ink">
            {t('home.weeklyDays', { done: 0, goal: GOAL_DAYS })}
          </AppText>
        </View>
        <SoonTag />
      </View>
      <View className="flex-row justify-between" style={{ marginTop: 14 }}>
        {days.map((day) => (
          <View key={day} className="items-center" style={{ gap: 6 }}>
            <AppText size={11} className="text-ink2">
              {day}
            </AppText>
            <View className="bg-surface2" style={{ width: 32, height: 32, borderRadius: 16 }} />
          </View>
        ))}
      </View>
      <View className="flex-1" />
      <View className="flex-row border-t border-line" style={{ marginTop: 14, paddingTop: 12 }}>
        {totals.map((total, index) => (
          <View
            key={total.label}
            className={`flex-1 items-center ${index === 1 ? 'border-x border-line' : ''}`}
          >
            <AppText weight="semibold" size={18} className="text-ink">
              {total.value}
            </AppText>
            <AppText size={12} className="mt-0.5 text-center text-ink2">
              {total.label}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}
