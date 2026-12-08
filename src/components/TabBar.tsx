import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TABS, type TabName } from '@/navigation/tabs';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { Tap } from './Pressable';

/**
 * The design's 84 pt bar puts the labels 20 pt above the bottom edge of an iPhone (inset 34). Android's
 * gesture bar is drawn inside the whole inset, so there the labels must clear all of it (seen on the emulator).
 */
function bottomPadding(inset: number): number {
  return Math.max(8, Platform.OS === 'ios' ? inset - 14 : inset);
}

export type TabBarProps = { active: TabName; onSelect: (tab: TabName) => void };

/** The phone's bottom tab bar (TabBar.dc.html): icon in a 56 × 30 pill, label under it. */
export function TabBar({ active, onSelect }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('tabs.navLabel')}
      className="flex-row border-t border-line bg-surface"
      style={{
        paddingTop: 8,
        paddingHorizontal: 6,
        paddingBottom: bottomPadding(insets.bottom),
      }}
    >
      {TABS.map((tab) => {
        const selected = tab.name === active;
        const label = t(tab.labelKey);
        return (
          <Tap
            key={tab.name}
            label={label}
            role="tab"
            testID={`tab-${tab.name}`}
            selected={selected}
            onPress={() => onSelect(tab.name)}
            className="flex-1 items-center"
            style={{ gap: 3, minHeight: 48 }}
          >
            <View
              testID={`tab-pill-${tab.name}`}
              // Android flattens a view with no background out of its tree; given one later, it loses
              // its corner radius (a square pill). Keep it a real view.
              collapsable={false}
              className={`items-center justify-center ${selected ? 'bg-primary-tint' : ''}`}
              style={{ width: 56, height: 30, borderRadius: 15 }}
            >
              <Icon name={tab.icon} size={22} tone={selected ? 'primary' : 'ink2'} />
            </View>
            <AppText
              weight={selected ? 'semibold' : 'medium'}
              size={11}
              className={selected ? 'text-primary' : 'text-ink2'}
              numberOfLines={1}
            >
              {label}
            </AppText>
          </Tap>
        );
      })}
    </View>
  );
}
