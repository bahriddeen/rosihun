import { Switch } from 'react-native';

import { useColors } from '@/theme/useColors';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

export type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** What a screen reader says ("Show vowel marks"). */
  label: string;
  disabled?: boolean;
  testID?: string;
};

/**
 * The system switch in the design's colours. In dark mode the knob is light and the off track mid-grey:
 * a card-coloured knob on a dark line could not be seen.
 */
export function Toggle({ value, onValueChange, label, disabled, testID }: ToggleProps) {
  const colors = useColors();
  const dark = useResolvedColorScheme() === 'dark';
  const off = dark ? colors.lineStrong : colors.line;
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: off, true: colors.primary }}
      thumbColor={dark ? colors.ink : colors.surface}
      ios_backgroundColor={off}
      testID={testID}
    />
  );
}
