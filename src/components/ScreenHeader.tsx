import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** Back button: true (default) goes back, a function does something else, false hides it. */
  back?: boolean | (() => void);
  /** Buttons at the end (search, more…). */
  actions?: ReactNode;
  /** Tab screens: a large 24 pt title without a back button (Library.dc.html). */
  large?: boolean;
};

export function ScreenHeader({
  title,
  subtitle,
  back = true,
  actions,
  large = false,
}: ScreenHeaderProps) {
  const { t } = useTranslation();
  const onBack = typeof back === 'function' ? back : () => router.back();
  return (
    <View
      className="flex-row items-center"
      style={{ minHeight: 44, gap: 8, marginTop: large ? 16 : 8 }}
    >
      {back && !large ? (
        <IconButton icon="back" label={t('common.back')} onPress={onBack} variant="plain" />
      ) : null}
      <View className="flex-1">
        <AppText
          accessibilityRole="header"
          weight="semibold"
          size={large ? 24 : 17}
          className="text-ink"
          numberOfLines={2}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText size={13} className="text-ink2" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actions ? (
        <View className="flex-row items-center" style={{ gap: 8 }}>
          {actions}
        </View>
      ) : null}
    </View>
  );
}
