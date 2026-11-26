import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function LibraryScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen title={t('tabs.books')}>
      <AppText className="text-center text-base text-ink2">{t('placeholder.comingSoon')}</AppText>
    </PlaceholderScreen>
  );
}
