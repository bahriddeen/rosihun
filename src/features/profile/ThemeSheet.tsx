import { useTranslation } from 'react-i18next';

import { ChoiceSheet } from '@/components/ChoiceSheet';
import { useSettings } from '@/stores/settings';
import type { ThemePreference } from '@/theme/tokens';

export const THEME_LABEL_KEYS = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
} as const satisfies Record<ThemePreference, string>;
const THEMES = ['system', 'light', 'dark'] as const satisfies readonly ThemePreference[];

/** The app's colours: follow the phone (System), Light or Dark. */
export function ThemeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const theme = useSettings((state) => state.theme);
  const setTheme = useSettings((state) => state.setTheme);
  return (
    <ChoiceSheet
      visible={visible}
      onClose={onClose}
      title={t('settings.theme')}
      options={THEMES.map((value) => ({ value, label: t(THEME_LABEL_KEYS[value]) }))}
      value={theme}
      onChange={setTheme}
    />
  );
}
