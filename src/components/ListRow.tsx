import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { useTranslation } from 'react-i18next';

import type { ColorToken } from '@/theme/tokens';

import { AppText } from './AppText';
import { SoonTag } from './Chip';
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
  /** A feature from a later step: a "soon" tag, and the row is read as one item ending in "soon". */
  soon?: boolean;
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
  soon = false,
  separator = false,
  disabled,
  testID,
}: ListRowProps) {
  const { t } = useTranslation();
  // With very large text a value beside the title squeezes it to a letter or two a line: stack them.
  const stacked = useWindowDimensions().fontScale >= 1.3;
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
        {value && stacked ? (
          <AppText size={14} className="mt-0.5 text-ink2">
            {value}
          </AppText>
        ) : null}
      </View>
      {value && !stacked ? (
        <AppText size={14} className="text-ink2" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {/* A tag aligns itself to the start; its own box lets the row centre it. */}
      {trailing ? <View>{trailing}</View> : null}
      {soon ? (
        <View>
          <SoonTag />
        </View>
      ) : null}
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
    <View
      className={className}
      style={style}
      testID={testID}
      accessible={soon || undefined}
      accessibilityLabel={
        soon ? [title, subtitle, t('tags.soon')].filter(Boolean).join(', ') : undefined
      }
    >
      {body}
    </View>
  );
}
