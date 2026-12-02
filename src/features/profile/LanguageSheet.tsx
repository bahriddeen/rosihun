import { useTranslation } from 'react-i18next';

import { useUiLanguage } from '@/components/AppText';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { LANGUAGES } from '@/lib/i18n/languages';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { reportError } from '@/lib/reportError';

/** The app language, each name in its own language. Switching to or from Arabic restarts the app once. */
export function LanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  return (
    <ChoiceSheet
      visible={visible}
      onClose={onClose}
      title={t('settings.language')}
      options={LANGUAGES.map((value) => ({ value, label: t(`languages.${value}`) }))}
      value={language}
      onChange={(next) => {
        switchLanguage(next).catch((error: unknown) => reportError(error, 'profile.language'));
      }}
    />
  );
}
