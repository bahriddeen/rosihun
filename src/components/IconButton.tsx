import type { ColorToken } from '@/theme/tokens';

import { Icon } from './Icon';
import type { IconName } from './icons';
import { Tap } from './Pressable';

const VARIANTS: Record<
  'plain' | 'outline' | 'tint' | 'onPrimary',
  { box: string; icon: ColorToken }
> = {
  plain: { box: '', icon: 'ink' },
  outline: { box: 'bg-surface border border-line', icon: 'ink' },
  tint: { box: 'bg-primary-tint', icon: 'primary' },
  /** On a primary-coloured header (Paywall.dc.html). */
  onPrimary: { box: '', icon: 'onPrimary' },
};

export type IconButtonProps = {
  icon: IconName;
  /** Required: an icon alone says nothing to a screen reader. */
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  size?: number;
  disabled?: boolean;
  selected?: boolean;
  testID?: string;
};

/** A round 44 × 44 button with one icon (search, back, close, more…). */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  size = 44,
  disabled,
  selected,
  testID,
}: IconButtonProps) {
  const look = VARIANTS[variant];
  return (
    <Tap
      label={label}
      onPress={onPress}
      disabled={disabled}
      selected={selected}
      testID={testID}
      className={`items-center justify-center ${look.box}`}
      style={{ width: size, height: size, borderRadius: size / 2, opacity: disabled ? 0.5 : 1 }}
    >
      <Icon name={icon} size={Math.round(size * 0.45)} tone={look.icon} />
    </Tap>
  );
}
