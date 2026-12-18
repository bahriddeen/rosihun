import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';

import { OFL_TEXT, OPEN_FONTS } from './fontLicences';

/**
 * The open fonts the app ships, with their copyright lines and the SIL Open Font License, which must go
 * with them (L5). Static text: nothing loads, so there is no loading, empty or error state. The licence
 * is legal text and stays in English, written left to right.
 */
export function LicencesScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <ScreenHeader title={t('licences.title')} />
      <AppText size={14} leading={1.5} className="mt-2 text-ink2">
        {t('licences.intro')}
      </AppText>
      <View className="mt-4 rounded-2xl border border-line bg-surface px-4">
        {OPEN_FONTS.map((font, i) => (
          <View
            key={font.name}
            className={i < OPEN_FONTS.length - 1 ? 'border-b border-line py-3' : 'py-3'}
          >
            <AppText weight="semibold" size={15} className="text-ink">
              {font.name}
            </AppText>
            <AppText
              size={12}
              leading={1.5}
              className="mt-0.5 text-ink2"
              style={{ writingDirection: 'ltr' }}
            >
              {font.copyright}
            </AppText>
          </View>
        ))}
      </View>
      <AppText
        size={12}
        leading={1.5}
        className="mb-8 mt-5 text-ink2"
        style={{ writingDirection: 'ltr', textAlign: 'left' }}
      >
        {OFL_TEXT}
      </AppText>
    </Screen>
  );
}
