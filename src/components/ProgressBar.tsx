import { View } from 'react-native';

export type ProgressBarProps = {
  /** 0…1; values outside are clamped. */
  value: number;
  /** What a screen reader says, e.g. "42%" or "3 of 7 chapters". */
  label: string;
  height?: number;
  tone?: 'primary' | 'accent' | 'correct';
};

const FILL = { primary: 'bg-primary', accent: 'bg-accent', correct: 'bg-correct-line' } as const;

/** A thin progress line. The fill starts at the start edge, so it grows right-to-left in Arabic. */
export function ProgressBar({ value, label, height = 4, tone = 'primary' }: ProgressBarProps) {
  const percent = Math.round(Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      className="overflow-hidden bg-line"
      style={{ height, borderRadius: height / 2 }}
    >
      <View
        testID="progress-fill"
        className={`h-full ${FILL[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </View>
  );
}
