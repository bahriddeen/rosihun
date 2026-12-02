import { View } from 'react-native';

import { AppText } from './AppText';
import { Tap } from './Pressable';

export type SectionHeaderProps = {
  title: string;
  action?: { label: string; onPress: () => void };
};

/** A small grey heading over a group ("Free", "Recent"), with an optional link at the end ("See all"). */
export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View
      className="flex-row items-center justify-between"
      style={{ marginTop: 18, marginBottom: 8 }}
    >
      <AppText accessibilityRole="header" weight="semibold" size={13} className="text-ink2">
        {title}
      </AppText>
      {action ? (
        <Tap label={action.label} onPress={action.onPress} role="link">
          <AppText weight="semibold" size={13} className="text-primary">
            {action.label}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}
