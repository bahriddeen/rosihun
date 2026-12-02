import { Switch } from 'react-native';

import { useColors } from '@/theme/useColors';

export type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** What a screen reader says ("Show vowel marks"). */
  label: string;
  disabled?: boolean;
  testID?: string;
};

/** The system switch in the design's colours. */
export function Toggle({ value, onValueChange, label, disabled, testID }: ToggleProps) {
  const colors = useColors();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: colors.line, true: colors.primary }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.line}
      testID={testID}
    />
  );
}
