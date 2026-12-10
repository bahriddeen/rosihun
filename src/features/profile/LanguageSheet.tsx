import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChoiceList } from '@/components/ChoiceSheet';
import { Sheet } from '@/components/Sheet';
import { isRTL, LANGUAGES, type Language } from '@/lib/i18n/languages';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';

/**
 * The app language, each name in its own language. Switching to or from Arabic restarts the app once,
 * so the sheet asks first (in the same sheet: iOS can't open a second while one closes).
 */
export function LanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const [pending, setPending] = useState<Language | null>(null);
  const close = () => {
    setPending(null);
    onClose();
  };
  const apply = (next: Language) => {
    close();
    // Before the switch: a change to or from Arabic restarts the app right after.
    track('language_changed', { language: next });
    switchLanguage(next).catch((error: unknown) => reportError(error, 'profile.language'));
  };
  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={pending ? t('languageRestart.title') : t('settings.language')}
    >
      {pending ? (
        <>
          <AppText size={14} className="text-ink2">
            {t('languageRestart.body')}
          </AppText>
          <View className="mt-4 gap-2.5 pb-2">
            <Button label={t('languageRestart.continue')} onPress={() => apply(pending)} block />
            <Button label={t('common.cancel')} variant="secondary" onPress={close} block />
          </View>
        </>
      ) : (
        <ChoiceList
          label={t('settings.language')}
          options={LANGUAGES.map((value) => ({ value, label: t(`languages.${value}`) }))}
          value={language}
          onChoose={(next) => {
            if (next === language) close();
            else if (isRTL(next) !== isRTL(language)) setPending(next);
            else apply(next);
          }}
        />
      )}
    </Sheet>
  );
}
