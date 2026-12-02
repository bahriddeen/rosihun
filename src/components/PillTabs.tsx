import { View } from 'react-native';

import { AppText } from './AppText';
import { Tap } from './Pressable';

export type PillTabsProps<T extends string> = {
  /** Name of the tab group for screen readers. */
  label: string;
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Two or three tabs in a rounded track (Tests: Books / Fiqh chapters; the reader's side panel). */
export function PillTabs<T extends string>({ label, tabs, value, onChange }: PillTabsProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      className="flex-row bg-surface2"
      style={{ borderRadius: 12, padding: 3, gap: 2 }}
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <Tap
            key={tab.value}
            label={tab.label}
            role="tab"
            selected={selected}
            onPress={() => onChange(tab.value)}
            className={`flex-1 items-center justify-center ${selected ? 'bg-surface' : ''}`}
            style={{ height: 34, borderRadius: 9, paddingHorizontal: 6 }}
          >
            <AppText
              weight={selected ? 'semibold' : 'medium'}
              size={14}
              className={selected ? 'text-ink' : 'text-ink2'}
              numberOfLines={1}
            >
              {tab.label}
            </AppText>
          </Tap>
        );
      })}
    </View>
  );
}
