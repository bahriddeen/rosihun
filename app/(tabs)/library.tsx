import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function LibraryScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen title={t('tabs.books')}>
      <Text className="text-center text-base text-ink2">{t('placeholder.comingSoon')}</Text>
    </PlaceholderScreen>
  );
}
