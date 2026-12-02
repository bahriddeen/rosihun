import { useTranslation } from 'react-i18next';

import { SoonScreen } from '@/components/SoonScreen';

export default function Route() {
  const { t } = useTranslation();
  return <SoonScreen title={t('tabs.resources')} tab />;
}
