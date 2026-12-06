import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { isLayoutRTL } from '@/lib/direction';
import type { ColorToken } from '@/theme/tokens';
import { useColors } from '@/theme/useColors';

import { ICONS, type IconName } from './icons';

export type IconProps = {
  name: IconName;
  size?: number;
  /** A design token (default `ink`); `color` wins when given (e.g. a book colour). */
  tone?: ColorToken;
  color?: string;
  strokeWidth?: number;
  /** Filled with the same colour (an "on" bookmark, Reader.dc.html). */
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * One of the design's outline icons. Directional icons are mirrored in right-to-left layouts.
 * Icons are never read out on their own: the button or row around them carries the label.
 */
export function Icon({
  name,
  size = 24,
  tone = 'ink',
  color,
  strokeWidth,
  filled = false,
  style,
  testID,
}: IconProps) {
  const colors = useColors();
  const icon = ICONS[name];
  const mirrored = 'mirror' in icon && icon.mirror && isLayoutRTL();
  return (
    <View
      testID={testID}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: size, height: size },
        mirrored ? { transform: [{ scaleX: -1 }] } : null,
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d={icon.d}
          fill={filled ? (color ?? colors[tone]) : 'none'}
          stroke={color ?? colors[tone]}
          strokeWidth={strokeWidth ?? ('strokeWidth' in icon ? icon.strokeWidth : 1.6)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
