import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function ResourcesScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen title={t('tabs.resources')}>
      <AppText className="text-center text-base text-ink2">{t('placeholder.comingSoon')}</AppText>
    </PlaceholderScreen>
  );
}
