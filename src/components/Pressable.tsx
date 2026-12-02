import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export type TapRole = 'button' | 'link' | 'tab' | 'radio' | 'switch' | 'checkbox' | 'menuitem';

export type TapProps = Omit<
  PressableProps,
  'accessibilityLabel' | 'accessibilityRole' | 'style'
> & {
  /** What a screen reader says. Required: every tappable thing must have a name. */
  label: string;
  role?: TapRole;
  selected?: boolean;
  checked?: boolean;
  className?: string;
  /**
   * A plain style, never a function: NativeWind drops a style function when `className` is also set
   * (found on the Android emulator: sizes vanished). The pressed look comes from `active:` instead.
   */
  style?: StyleProp<ViewStyle>;
};

/**
 * Every tappable element goes through Tap: it always has a role and a name for screen readers, reports
 * disabled / selected states, dims while pressed and reaches a little beyond its edges (44 pt targets).
 */
export function Tap({
  label,
  role = 'button',
  disabled,
  selected,
  checked,
  hitSlop,
  className,
  ...props
}: TapProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected, checked }}
      disabled={disabled}
      hitSlop={hitSlop ?? 8}
      className={`${className ?? ''}${disabled ? '' : ' active:opacity-70'}`}
      {...props}
    />
  );
}
