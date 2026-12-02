import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import type { FiqhChapter } from '@/content/schema/fiqh';

import { FIQH_ARABIC } from '../tests/FiqhChapterList';

export type ChapterTab = 'test' | 'exercises' | 'tables';

const TABS: { tab: ChapterTab; icon: IconName }[] = [
  { tab: 'test', icon: 'tests' },
  { tab: 'exercises', icon: 'exercises' },
  { tab: 'tables', icon: 'table' },
];

/** Goes back to where the chapter was opened from, or to the Tests tab's fiqh list. */
export function leaveChapter() {
  if (router.canGoBack()) router.back();
  else router.dismissTo({ pathname: '/tests', params: { tab: 'fiqh' } });
}

function openTab(chapter: FiqhChapter, tab: ChapterTab) {
  // Replace, so Back leaves the chapter instead of walking back through its tabs.
  if (tab === 'test') router.replace({ pathname: '/fiqh/[chapter]', params: { chapter } });
  else if (tab === 'exercises')
    router.replace({ pathname: '/fiqh/[chapter]/exercises', params: { chapter } });
  else router.replace({ pathname: '/fiqh/[chapter]/tables', params: { chapter } });
}

/** A fiqh chapter's header (QHead.dc.html): back, the chapter's name and Arabic title, three tabs. */
export function ChapterHeader({ chapter, active }: { chapter: FiqhChapter; active: ChapterTab }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  return (
    <View className="bg-bg">
      <View className="flex-row items-center gap-0.5 px-2 pt-3">
        <IconButton icon="back" label={t('tests.tabFiqh')} onPress={leaveChapter} />
        <AppText weight="semibold" size={18} className="flex-1 text-ink" numberOfLines={1}>
          {t(`fiqh.chapters.${chapter}.name`)}
        </AppText>
        {language === 'ar' ? null : (
          <ArabicText font="naskh" size={18} leading={1.4} className="px-3 text-ink2">
            {FIQH_ARABIC[chapter]}
          </ArabicText>
        )}
      </View>
      <View
        accessibilityRole="tablist"
        accessibilityLabel={t('fiqh.tabsLabel')}
        className="mt-1.5 flex-row gap-1 border-b border-line px-5"
      >
        {TABS.map(({ tab, icon }) => {
          const selected = tab === active;
          const label = t(`fiqh.tabs.${tab}`);
          return (
            <Tap
              key={tab}
              role="tab"
              label={label}
              selected={selected}
              onPress={() => (selected ? undefined : openTab(chapter, tab))}
              className={`flex-1 flex-row items-center justify-center gap-1.5 ${selected ? 'border-primary' : 'border-transparent'}`}
              style={{ height: 44, borderBottomWidth: 2, marginBottom: -1 }}
            >
              <Icon name={icon} size={18} tone={selected ? 'primary' : 'ink2'} />
              <AppText
                weight={selected ? 'semibold' : 'medium'}
                size={14}
                className={selected ? 'text-primary' : 'text-ink2'}
                numberOfLines={1}
              >
                {label}
              </AppText>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
