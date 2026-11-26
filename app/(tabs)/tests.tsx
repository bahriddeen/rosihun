import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function TestsScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen title={t('tabs.tests')}>
      <Text className="text-center text-base text-ink2">{t('placeholder.comingSoon')}</Text>
    </PlaceholderScreen>
  );
}
