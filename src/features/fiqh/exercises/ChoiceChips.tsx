import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Tap } from '@/components/Pressable';

import { deviceEmoji } from '../emoji';

/** One-of-several chips in a row that scrolls sideways (the workshop's kinds, the rulings' sets). */
export function ChoiceChips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Tap
            key={option.value}
            role="radio"
            label={option.label}
            checked={on}
            onPress={() => onChange(option.value)}
            className={`justify-center rounded-full px-3.5 ${on ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
            style={{ minHeight: 38, borderWidth: on ? 1.5 : 1 }}
          >
            <View>
              <AppText
                weight={on ? 'semibold' : 'medium'}
                size={14}
                className={on ? 'text-primary' : 'text-ink'}
                numberOfLines={1}
              >
                {deviceEmoji(option.label)}
              </AppText>
            </View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}
