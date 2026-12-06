import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';

type ContentErrorScreenProps = {
  /** Without it there is no Retry button (nothing the user can do in the app). */
  onRetry?: () => void;
  /** Default: the content database's title and text. user.db passes its own. */
  title?: string;
  body?: string;
};

/**
 * Shown when a database cannot be opened at startup (very rare: e.g. the phone's storage is full):
 * content.db by default, user.db with its own title and text.
 */
export function ContentErrorScreen({ onRetry, title, body }: ContentErrorScreenProps) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1 items-center justify-center bg-bg px-6">
        <AppText weight="semibold" className="text-center text-xl text-ink">
          {title ?? t('content.errorTitle')}
        </AppText>
        <AppText className="mt-3 text-center text-base text-ink2">
          {body ?? t('content.errorBody')}
        </AppText>
        {onRetry ? (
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
        ) : null}
      </View>
    </SafeAreaView>
  );
}
