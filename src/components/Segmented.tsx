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
};

/** A row of 2–4 exclusive choices (reader theme, test length…). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row bg-surface2"
      style={{ borderRadius: 12, padding: 4, gap: 4 }}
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
            className={`flex-1 items-center justify-center ${selected ? 'bg-surface border border-line' : ''}`}
            style={{ minHeight: 36, borderRadius: 9, paddingHorizontal: 8 }}
          >
            <AppText
              weight={selected ? 'semibold' : 'medium'}
              size={14}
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
