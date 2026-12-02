import * as Sentry from '@sentry/react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Segmented } from '@/components/Segmented';
import { Toggle } from '@/components/Toggle';
import { LANGUAGES, type Language } from '@/lib/i18n/languages';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { reportError } from '@/lib/reportError';
import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';
import { useSettings } from '@/stores/settings';
import type { ThemePreference } from '@/theme/tokens';

const THEMES = ['system', 'light', 'dark'] as const satisfies readonly ThemePreference[];
const THEME_LABEL_KEYS = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
} as const;

// Language and theme from Phase 0, on the new components. The real Profile screen arrives in Task 12.
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const theme = useSettings((state) => state.theme);
  const setTheme = useSettings((state) => state.setTheme);
  const devPremium = useDevPremium((state) => state.enabled);
  const setDevPremium = useDevPremium((state) => state.setEnabled);
  const [sentryTestSent, setSentryTestSent] = useState(false);

  const pickLanguage = (language: Language) => {
    switchLanguage(language).catch((error: unknown) => reportError(error, 'language'));
  };

  return (
    <Screen>
      <ScreenHeader title={t('tabs.profile')} large />
      <AppText weight="semibold" size={13} className="mb-2 mt-5 text-ink2">
        {t('settings.language')}
      </AppText>
      <Segmented
        label={t('settings.language')}
        options={LANGUAGES.map((value) => ({ value, label: t(`languages.${value}`) }))}
        value={
          (LANGUAGES as readonly string[]).includes(i18n.language)
            ? (i18n.language as Language)
            : 'uz'
        }
        onChange={pickLanguage}
      />
      <AppText weight="semibold" size={13} className="mb-2 mt-5 text-ink2">
        {t('settings.theme')}
      </AppText>
      <Segmented
        label={t('settings.theme')}
        options={THEMES.map((value) => ({ value, label: t(THEME_LABEL_KEYS[value]) }))}
        value={theme}
        onChange={setTheme}
      />

      {/* Development and preview builds only. */}
      {isProductionBuild() ? null : (
        <View className="mt-8" style={{ gap: 16 }}>
          <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
            <AppText size={15} className="flex-1 text-ink">
              {t('debug.premiumPreview')}
            </AppText>
            <Toggle
              value={devPremium}
              onValueChange={setDevPremium}
              label={t('debug.premiumPreview')}
            />
          </View>
          <Button
            variant="secondary"
            label={sentryTestSent ? t('debug.sentrySent') : t('debug.sentryTest')}
            onPress={() => {
              Sentry.captureException(new Error('Rosihun: Sentry test error (Phase 0)'));
              setSentryTestSent(true);
            }}
          />
        </View>
      )}
    </Screen>
  );
}
