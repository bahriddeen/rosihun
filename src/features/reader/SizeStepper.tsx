import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/IconButton';
import { READER_SIZES } from '@/theme/reader';

const SIZE_STEPS = READER_SIZES.arabic.length;

/** Smaller / larger buttons around six growing dots: the reading text size (READER_SIZES step). */
export function SizeStepper({
  size,
  onChange,
}: {
  size: number;
  onChange: (size: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center" style={{ gap: 12, marginTop: 6 }}>
      <IconButton
        icon="minus"
        label={t('reader.smaller')}
        variant="outline"
        disabled={size <= 0}
        onPress={() => onChange(size - 1)}
      />
      <View
        className="flex-1 flex-row items-center justify-between"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('reader.size')}
        accessibilityValue={{
          min: 1,
          max: SIZE_STEPS,
          now: size + 1,
          text: `${size + 1} / ${SIZE_STEPS}`,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          const { actionName } = event.nativeEvent;
          const step =
            actionName === 'increment' ? size + 1 : actionName === 'decrement' ? size - 1 : size;
          if (step !== size && step >= 0 && step < SIZE_STEPS) onChange(step);
        }}
      >
        {Array.from({ length: SIZE_STEPS }, (_, step) => (
          <View
            key={step}
            className={step <= size ? 'bg-primary' : 'bg-line'}
            style={{ width: 8 + step * 2, height: 8 + step * 2, borderRadius: 8 }}
          />
        ))}
      </View>
      <IconButton
        icon="plus"
        label={t('reader.larger')}
        variant="outline"
        disabled={size >= SIZE_STEPS - 1}
        onPress={() => onChange(size + 1)}
      />
    </View>
  );
}
