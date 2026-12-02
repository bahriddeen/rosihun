import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ColorToken } from '@/theme/tokens';

import { AppText } from './AppText';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { Tap } from './Pressable';

const TONES: Record<string, { box: string; text: string; icon: ColorToken }> = {
  neutral: { box: 'bg-neutral-bg', text: 'text-neutral-ink', icon: 'neutralInk' },
  primary: { box: 'bg-primary-tint', text: 'text-primary', icon: 'primary' },
  accent: { box: 'bg-surface2', text: 'text-accent-ink', icon: 'accentInk' },
  correct: { box: 'bg-correct-bg', text: 'text-correct-ink', icon: 'correctInk' },
  wrong: { box: 'bg-wrong-bg', text: 'text-wrong-ink', icon: 'wrongInk' },
  missed: { box: 'bg-missed-bg', text: 'text-missed-ink', icon: 'missedInk' },
};
export type ChipTone = 'neutral' | 'primary' | 'accent' | 'correct' | 'wrong' | 'missed';

export type ChipProps = {
  label: string;
  tone?: ChipTone;
  icon?: IconName;
  /** "tag" is the small label (radius 8); "pill" the taller rounded chip (height 30). */
  shape?: 'tag' | 'pill';
};

/** A small coloured label: "Premium", "Free", "Soon", a streak, a score. */
export function Chip({ label, tone = 'neutral', icon, shape = 'tag' }: ChipProps) {
  const look = TONES[tone] ?? TONES.neutral!;
  const box =
    shape === 'pill'
      ? { height: 30, paddingHorizontal: 10, borderRadius: 15 }
      : { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 };
  return (
    <View className={`flex-row items-center self-start ${look.box}`} style={[box, { gap: 4 }]}>
      {icon ? <Icon name={icon} size={13} tone={look.icon} strokeWidth={2} /> : null}
      <AppText weight="semibold" size={12} className={look.text} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
};

/** A chip that can be switched on and off (test builder topics, filters). Pill shape, radius 18. */
export function FilterChip({ label, selected, onPress, icon }: FilterChipProps) {
  return (
    <Tap
      label={label}
      role="checkbox"
      checked={selected}
      onPress={onPress}
      className={`flex-row items-center border ${selected ? 'bg-primary border-primary' : 'bg-surface border-line'}`}
      style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, gap: 6 }}
    >
      {icon ? <Icon name={icon} size={15} tone={selected ? 'onPrimary' : 'ink2'} /> : null}
      <AppText
        weight="medium"
        size={14}
        className={selected ? 'text-on-primary' : 'text-ink'}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Tap>
  );
}

export function SoonTag() {
  const { t } = useTranslation();
  return <Chip label={t('tags.soon')} tone="neutral" icon="clock" />;
}

export function PremiumTag({ label }: { label?: string }) {
  const { t } = useTranslation();
  return <Chip label={label ?? t('tags.premium')} tone="accent" icon="crown" />;
}

export function FreeTag() {
  const { t } = useTranslation();
  return <Chip label={t('tags.free')} tone="primary" />;
}
