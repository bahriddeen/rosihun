import { View } from 'react-native';

import { AppText } from './AppText';
import { Tap } from './Pressable';

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedProps<T extends string> = {
  /** Name of the whole choice for screen readers ("Background", "Text size"). */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Each choice at least as wide as its word, sharing what is left, instead of equal widths ("Hammasi" is never cut off). */
  fit?: boolean;
  /**
   * With `fit`: only as wide as the words, not filling the row, and a little smaller, so something can
   * sit beside it (the phone test builder's summary, sized as TestBuilder.dc.html).
   */
  compact?: boolean;
};

/** A row of 2–4 exclusive choices (reader theme, test length…). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  fit = false,
  compact = false,
}: SegmentedProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row bg-surface2"
      style={{ borderRadius: compact ? 10 : 12, padding: compact ? 3 : 4, gap: compact ? 2 : 4 }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Tap
            key={option.value}
            label={option.label}
            role="radio"
            selected={selected}
            onPress={() => onChange(option.value)}
            className={`items-center justify-center ${selected ? 'bg-surface border border-line' : ''}`}
            style={{
              // A plain style: the flex-1 class did not reach the choices inside a sheet on Android.
              flex: fit ? undefined : 1,
              minHeight: compact ? 32 : 36,
              borderRadius: compact ? 8 : 9,
              paddingHorizontal: fit && !compact ? 10 : 8,
              minWidth: fit ? 40 : undefined,
              flexGrow: fit && !compact ? 1 : undefined,
            }}
          >
            <AppText
              weight={selected ? 'semibold' : 'medium'}
              size={compact ? 13 : 14}
              className={selected ? 'text-ink' : 'text-ink2'}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Tap>
        );
      })}
    </View>
  );
}
