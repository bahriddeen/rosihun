import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import { useUiLanguage } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { uiFontFamily } from '@/theme/fonts';
import { useColors } from '@/theme/useColors';

/** Search (Phase 3): the field from the design, switched off, and a note saying when it comes. */
export function SearchScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen scroll={false}>
      <View className="mt-2 flex-row items-center gap-1" style={{ marginStart: -12 }}>
        <IconButton icon="back" label={t('common.back')} onPress={back} />
        <View
          className="flex-1 flex-row items-center gap-2 rounded-full border border-line bg-surface px-3.5"
          style={{ height: 44 }}
        >
          <Icon name="search" size={18} tone="ink2" />
          <TextInput
            editable={false}
            accessibilityLabel={t('library.searchLabel')}
            placeholder={t('home.searchPlaceholder')}
            placeholderTextColor={colors.ink2}
            className="flex-1"
            style={{
              fontFamily: uiFontFamily(language, 'regular'),
              fontSize: 15,
              color: colors.ink,
            }}
          />
        </View>
      </View>
      <StateView kind="soon" title={t('search.soon')} body={t('search.soonBody')} />
    </Screen>
  );
}
