import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { ColorToken } from '@/theme/tokens';
import { useColors } from '@/theme/useColors';

export type ProgressRingProps = {
  /** 0…1 */
  value: number;
  label: string;
  size?: number;
  stroke?: number;
  tone?: Extract<ColorToken, 'primary' | 'correctLine' | 'missedLine' | 'wrongLine' | 'accent'>;
  /** Shown in the middle (the score). */
  children?: ReactNode;
};

/** The round score of the result screens: a track and an arc starting at the top. */
export function ProgressRing({
  value,
  label,
  size = 120,
  stroke = 10,
  tone = 'primary',
  children,
}: ProgressRingProps) {
  const colors = useColors();
  const fraction = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.line}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors[tone]}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - fraction)}
        />
      </Svg>
      {children}
    </View>
  );
}
