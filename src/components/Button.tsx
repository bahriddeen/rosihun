import { View } from 'react-native';

import type { ColorToken } from '@/theme/tokens';

import { AppText } from './AppText';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Tap } from './Pressable';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'tint' | 'ghost';

const VARIANTS: Record<
  ButtonVariant,
  { box: string; text: string; icon: ColorToken; borderWidth?: number }
> = {
  primary: { box: 'bg-primary', text: 'text-on-primary', icon: 'onPrimary' },
  secondary: { box: 'bg-surface border border-line', text: 'text-ink', icon: 'ink' },
  /** The second action beside a primary one (book page "Test"). */
  outline: {
    box: 'bg-surface border-primary',
    text: 'text-primary',
    icon: 'primary',
    borderWidth: 1.5,
  },
  tint: { box: 'bg-primary-tint', text: 'text-primary', icon: 'primary' },
  ghost: { box: '', text: 'text-primary', icon: 'primary' },
};

const SIZES = {
  md: { height: 44, borderRadius: 10, paddingHorizontal: 16, text: 15, icon: 18 },
  lg: { height: 52, borderRadius: 14, paddingHorizontal: 20, text: 16, icon: 20 },
  /** A bottom bar with two buttons side by side (the phone test builder). */
  bar: { height: 50, borderRadius: 14, paddingHorizontal: 12, text: 15, icon: 18 },
} as const;

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  icon?: IconName;
  /** Icon after the label (e.g. an arrow) instead of before it. */
  iconAfter?: boolean;
  /** A small chevron after the label: the button opens a menu or sheet. */
  menu?: boolean;
  disabled?: boolean;
  /** Stretch to the full width of the parent. */
  block?: boolean;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconAfter = false,
  menu = false,
  disabled,
  block = false,
  testID,
}: ButtonProps) {
  const look = VARIANTS[variant];
  const { text, icon: iconSize, ...box } = SIZES[size];
  const glyph = icon ? <Icon name={icon} size={iconSize} tone={look.icon} /> : null;
  return (
    <Tap
      label={label}
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      className={`flex-row items-center justify-center gap-2 ${look.box} ${block ? 'self-stretch' : 'self-start'}`}
      style={[
        box,
        look.borderWidth ? { borderWidth: look.borderWidth } : null,
        disabled ? { opacity: 0.5 } : null,
      ]}
    >
      {iconAfter ? null : glyph}
      <AppText weight="semibold" size={text} className={look.text} numberOfLines={1}>
        {label}
      </AppText>
      {iconAfter ? glyph : null}
      {menu ? <Icon name="chevron-down" size={16} tone={look.icon} /> : null}
      {/* Keeps the label centred when the icon sits on one side only. */}
      {glyph && variant === 'ghost' ? <View /> : null}
    </Tap>
  );
}
