import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/lib/layout';
import { TABS, type TabName } from '@/navigation/tabs';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { LogoMark } from './Logo';
import { Tap } from './Pressable';

export type RailProps = {
  active: TabName;
  onSelect: (tab: TabName) => void;
  /** Opens the paywall; omit once Premium is unlocked (no button then). */
  onPremium?: () => void;
};

/**
 * The tablet's side rail (Rail.dc.html), at the start edge: logo, the five tabs with a 56 × 34 pill, and a
 * Premium button at the bottom. On short screens (a phone on its side) it drops the logo and the button.
 */
export function Rail({ active, onSelect, onPremium }: RailProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { compactHeight } = useLayout();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('tabs.navLabel')}
      testID="rail"
      className="border-e border-line bg-surface"
      // The side insets (camera, rounded corners) are kept clear by the app frame (AppStack).
      style={{ width: 96 }}
    >
      {/* Scrolls when the tabs do not fit (a phone on its side with large text). */}
      <ScrollView
        testID="rail-scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          paddingTop: insets.top + (compactHeight ? 8 : 20),
          paddingBottom: insets.bottom + (compactHeight ? 8 : 24),
        }}
      >
        {compactHeight ? null : (
          <View accessible accessibilityRole="image" accessibilityLabel={t('common.appName')}>
            <LogoMark size={48} />
          </View>
        )}
        <View style={{ gap: compactHeight ? 2 : 6, marginTop: compactHeight ? 0 : 32 }}>
          {TABS.map((tab) => {
            const selected = tab.name === active;
            const label = t(tab.name === 'index' ? 'tabs.homeShort' : tab.labelKey);
            return (
              <Tap
                key={tab.name}
                label={label}
                role="tab"
                testID={`tab-${tab.name}`}
                selected={selected}
                onPress={() => onSelect(tab.name)}
                className="items-center"
                style={{ width: 80, gap: 4, paddingVertical: compactHeight ? 3 : 6 }}
              >
                <View
                  testID={`tab-pill-${tab.name}`}
                  // Android flattens a view with no background out of its tree; given one later, it loses
                  // its corner radius (a square pill). Keep it a real view.
                  collapsable={false}
                  className={`items-center justify-center ${selected ? 'bg-primary-tint' : ''}`}
                  style={{ width: 56, height: 34, borderRadius: 17 }}
                >
                  <Icon name={tab.icon} size={24} tone={selected ? 'primary' : 'ink2'} />
                </View>
                <AppText
                  weight={selected ? 'semibold' : 'medium'}
                  size={12}
                  className={selected ? 'text-primary' : 'text-ink2'}
                  numberOfLines={1}
                >
                  {label}
                </AppText>
              </Tap>
            );
          })}
        </View>
        <View className="flex-1" />
        {onPremium && !compactHeight ? (
          <Tap
            label={t('tags.premium')}
            onPress={onPremium}
            className="items-center justify-center bg-surface2"
            style={{ width: 56, height: 56, borderRadius: 18 }}
          >
            <Icon name="crown" size={24} tone="accentInk" />
          </Tap>
        ) : null}
      </ScrollView>
    </View>
  );
}
