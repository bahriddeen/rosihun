import { View } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { Tap } from './Pressable';
import { Sheet } from './Sheet';

export type ChoiceSheetProps<T extends string> = {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: readonly { value: T; label: string }[];
  value: T;
  /** Called with the new choice; the sheet closes itself. */
  onChange: (value: T) => void;
};

/** A sheet with one list of choices (language, app theme): tap one to choose it and close. */
export function ChoiceSheet<T extends string>({
  visible,
  onClose,
  title,
  options,
  value,
  onChange,
}: ChoiceSheetProps<T>) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} className="pb-2">
        {options.map((option, i) => {
          const on = option.value === value;
          return (
            <Tap
              key={option.value}
              role="radio"
              label={option.label}
              selected={on}
              onPress={() => {
                onClose();
                if (!on) onChange(option.value);
              }}
              className={`flex-row items-center gap-3 ${i < options.length - 1 ? 'border-b border-line' : ''}`}
              style={{ minHeight: 56 }}
            >
              <AppText
                weight={on ? 'semibold' : 'regular'}
                size={16}
                className={`flex-1 ${on ? 'text-primary' : 'text-ink'}`}
              >
                {option.label}
              </AppText>
              {on ? <Icon name="check" size={20} tone="primary" /> : null}
            </Tap>
          );
        })}
      </View>
    </Sheet>
  );
}
