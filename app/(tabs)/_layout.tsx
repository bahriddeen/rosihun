import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { DEFAULT_LANGUAGE, isLanguage } from '@/lib/i18n/languages';
import { uiFontFamily } from '@/theme/fonts';

// Placeholder tab bar for Phase 0. The design's own tab bar (phone) and rail (tablet) come in Phase 2.
export default function TabsLayout() {
  const { t, i18n } = useTranslation();
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelStyle: { fontFamily: uiFontFamily(language, 'medium') },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="library" options={{ title: t('tabs.books') }} />
      <Tabs.Screen name="tests" options={{ title: t('tabs.tests') }} />
      <Tabs.Screen name="resources" options={{ title: t('tabs.resources') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}
