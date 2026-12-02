import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { ColorToken } from '@/theme/tokens';

import { AppText } from './AppText';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Tap } from './Pressable';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Short value at the end (current language, theme…). */
  value?: string;
  icon?: IconName;
  /** Colours of the icon square: its tint background and the icon. */
  iconTone?: { bg: string; fg: ColorToken };
  /** Something else at the end (a switch, a tag). */
  trailing?: ReactNode;
  onPress?: () => void;
  /** A line under the row (between rows of a group). */
  separator?: boolean;
  disabled?: boolean;
  testID?: string;
};

/** One row of a settings-style list (Profile.dc.html): icon square, title, value, chevron. Min height 52. */
export function ListRow({
  title,
  subtitle,
  value,
  icon,
  iconTone = { bg: 'bg-primary-tint', fg: 'primary' },
  trailing,
  onPress,
  separator = false,
  disabled,
  testID,
}: ListRowProps) {
  const body = (
    <>
      {icon ? (
        <View
          className={`items-center justify-center ${iconTone.bg}`}
          style={{ width: 32, height: 32, borderRadius: 10 }}
        >
          <Icon name={icon} size={18} tone={iconTone.fg} />
        </View>
      ) : null}
      <View className="flex-1" style={{ paddingVertical: 8 }}>
        <AppText size={15} className="text-ink">
          {title}
        </AppText>
        {subtitle ? (
          <AppText size={12} className="mt-0.5 text-ink2">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText size={14} className="text-ink2" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {/* A tag aligns itself to the start; its own box lets the row centre it. */}
      {trailing ? <View>{trailing}</View> : null}
      {onPress ? <Icon name="chevron-end" size={18} tone="lineStrong" /> : null}
    </>
  );
  const className = `flex-row items-center ${separator ? 'border-b border-line' : ''}`;
  const style = { minHeight: 52, gap: 12 };
  if (onPress) {
    return (
      <Tap
        label={value ? `${title}, ${value}` : title}
        onPress={onPress}
        disabled={disabled}
        className={className}
        style={style}
        testID={testID}
      >
        {body}
      </Tap>
    );
  }
  return (
    <View className={className} style={style} testID={testID}>
      {body}
    </View>
  );
}
