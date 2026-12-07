import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { percentText, useUserStats } from '@/features/stats/useUserStats';

/** Days a week with a question answered or two minutes of reading (PLAN.md §8 Q9). */
export const GOAL_DAYS = 5;

/** The weekly goal (Tab-Home.dc.html, Profile.dc.html): this week's active days, streak and totals. */
export function WeeklyGoalCard() {
  const { t } = useTranslation();
  const state = useUserStats();
  const stats = state.status === 'ready' ? state.data : null;
  const names = t('home.weekdays').split(',');
  const today = stats?.today;
  const streak = stats?.streak ?? 0;
  const totals = [
    { value: String(stats?.solved ?? 0), label: t('home.solved') },
    { value: percentText(stats?.percent ?? null), label: t('home.correct') },
    { value: String(stats?.lessonsRead ?? 0), label: t('home.lessonsRead') },
  ];
  return (
    <Card padding={20} style={{ borderRadius: 24, flexGrow: 1 }}>
      <View className="flex-row items-start justify-between" style={{ gap: 12 }}>
        <View>
          <AppText size={13} className="text-ink2">
            {t('home.weeklyGoal')}
          </AppText>
          <AppText weight="semibold" size={22} className="mt-0.5 text-ink">
            {t('home.weeklyDays', { done: stats?.activeThisWeek ?? 0, goal: GOAL_DAYS })}
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel={`${streak} ${t('home.streak')}`}
          className="flex-row items-center rounded-full bg-surface2"
          style={{ gap: 4, paddingHorizontal: 10, height: 30 }}
        >
          <Icon name="flame" size={16} tone="accent" />
          <AppText weight="semibold" size={14} className="text-ink">
            {streak}
          </AppText>
        </View>
      </View>
      <View className="flex-row justify-between" style={{ marginTop: 14 }}>
        {(stats?.week ?? names.map((_, i) => ({ day: String(i), active: false }))).map((day, i) => {
          const isToday = day.day === today;
          const label = [names[i] ?? '', isToday ? t('home.today') : null]
            .concat(day.active ? t('home.dayActive') : t('home.dayInactive'))
            .filter(Boolean)
            .join(', ');
          return (
            <View
              key={day.day}
              accessible
              accessibilityLabel={label}
              className="items-center"
              style={{ gap: 6 }}
            >
              <AppText size={11} className={isToday ? 'text-ink' : 'text-ink2'}>
                {names[i]}
              </AppText>
              <View
                className={`items-center justify-center ${day.active ? 'bg-primary' : 'bg-surface2'} ${isToday ? 'border-primary' : 'border-line'}`}
                style={{ width: 32, height: 32, borderRadius: 16, borderWidth: isToday ? 2 : 0 }}
              >
                {day.active ? <Icon name="check" size={16} tone="onPrimary" /> : null}
              </View>
            </View>
          );
        })}
      </View>
      <View className="flex-1" />
      <View className="flex-row border-t border-line" style={{ marginTop: 14, paddingTop: 12 }}>
        {totals.map((total, index) => (
          <View
            key={total.label}
            accessible
            accessibilityLabel={`${total.value} ${total.label}`}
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
