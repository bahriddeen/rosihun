import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';

type ContentErrorScreenProps = { onRetry: () => void };

/** Shown when the content database cannot be opened (very rare: e.g. the phone's storage is full). */
export function ContentErrorScreen({ onRetry }: ContentErrorScreenProps) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1 items-center justify-center bg-bg px-6">
        <AppText weight="semibold" className="text-center text-xl text-ink">
          {t('content.errorTitle')}
        </AppText>
        <AppText className="mt-3 text-center text-base text-ink2">{t('content.errorBody')}</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('content.retry')}
          onPress={onRetry}
          className="mt-8 rounded-xl bg-primary px-6 py-3"
        >
          <AppText weight="semibold" className="text-base text-on-primary">
            {t('content.retry')}
          </AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
