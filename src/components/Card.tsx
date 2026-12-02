import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Tap } from './Pressable';

const TONES = {
  surface: 'bg-surface border border-line',
  muted: 'bg-surface2 border border-line',
  tint: 'bg-primary-tint',
} as const;

export type CardProps = {
  children: ReactNode;
  tone?: keyof typeof TONES;
  /** 20 for the big home/profile cards, 16 for list groups and smaller cards (design). */
  radius?: 16 | 20;
  padding?: number;
  /** Makes the whole card one button; `label` is then required. */
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Card({
  children,
  tone = 'surface',
  radius = 20,
  padding = 16,
  onPress,
  label,
  style,
  testID,
}: CardProps) {
  const className = TONES[tone];
  const box = [{ borderRadius: radius, padding }, style];
  if (onPress) {
    return (
      <Tap label={label ?? ''} onPress={onPress} className={className} style={box} testID={testID}>
        {children}
      </Tap>
    );
  }
  return (
    <View className={className} style={box} testID={testID}>
      {children}
    </View>
  );
}
