import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { LANGUAGES, type Language } from '@/lib/i18n/languages';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { reportError } from '@/lib/reportError';
import { useSettings } from '@/stores/settings';
import type { ThemePreference } from '@/theme/tokens';

const THEMES: {
  value: ThemePreference;
  labelKey: `settings.${'themeSystem' | 'themeLight' | 'themeDark'}`;
}[] = [
  { value: 'system', labelKey: 'settings.themeSystem' },
  { value: 'light', labelKey: 'settings.themeLight' },
  { value: 'dark', labelKey: 'settings.themeDark' },
];

// Phase 0 check screen: switch language (incl. right-to-left Arabic) and app theme.
// The real Profile & Settings screens arrive in Phase 2.
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const theme = useSettings((state) => state.theme);
  const setTheme = useSettings((state) => state.setTheme);

  const pickLanguage = (language: Language) => {
    switchLanguage(language).catch((error: unknown) => reportError(error, 'language'));
  };

  return (
    <PlaceholderScreen title={t('tabs.profile')}>
      <Text className="mb-2 text-sm font-semibold text-ink2">{t('settings.language')}</Text>
      <View className="mb-6 flex-row gap-2" accessibilityRole="radiogroup">
        {LANGUAGES.map((language) => (
          <Choice
            key={language}
            label={t(`languages.${language}`)}
            selected={i18n.language === language}
            onPress={() => pickLanguage(language)}
          />
        ))}
      </View>

      <Text className="mb-2 text-sm font-semibold text-ink2">{t('settings.theme')}</Text>
      <View className="flex-row gap-2" accessibilityRole="radiogroup">
        {THEMES.map(({ value, labelKey }) => (
          <Choice
            key={value}
            label={t(labelKey)}
            selected={theme === value}
            onPress={() => setTheme(value)}
          />
        ))}
      </View>
    </PlaceholderScreen>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      className={`min-h-11 flex-1 items-center justify-center rounded-lg border px-3 ${
        selected ? 'border-primary bg-primary-tint' : 'border-line bg-surface'
      }`}
    >
      <Text className={selected ? 'font-semibold text-primary' : 'text-ink'}>{label}</Text>
    </Pressable>
  );
}
