import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Tap } from '@/components/Pressable';
import { plainText, type RichText } from '@/features/fiqh/richText';

import { RichTextView } from './RichTextView';

/** idle = not answered yet (or another option of an answered question); chosen = an exam's choice. */
export type OptionState = 'idle' | 'chosen' | 'correct' | 'wrong' | 'missed';

const LOOK: Record<OptionState, { box: string; badge: string; badgeText: string; mark: string }> = {
  idle: {
    box: 'bg-surface border-line',
    badge: 'bg-surface2',
    badgeText: 'text-ink2',
    mark: 'text-ink2',
  },
  chosen: {
    box: 'bg-primary-tint border-primary',
    badge: 'bg-primary',
    badgeText: 'text-on-primary',
    mark: 'text-primary',
  },
  correct: {
    box: 'bg-correct-bg border-correct-line',
    badge: 'bg-correct-line',
    badgeText: 'text-bg',
    mark: 'text-correct-ink',
  },
  missed: {
    box: 'bg-missed-bg border-missed-line',
    badge: 'bg-missed-line',
    badgeText: 'text-bg',
    mark: 'text-missed-ink',
  },
  wrong: {
    box: 'bg-wrong-bg border-wrong-line',
    badge: 'bg-wrong-line',
    badgeText: 'text-bg',
    mark: 'text-wrong-ink',
  },
};

export type OptionButtonProps = {
  letter: string;
  text: RichText;
  state: OptionState;
  /** "Correct answer" / "Your answer" after answering, or null. */
  mark: string | null;
  chosen: boolean;
  disabled: boolean;
  naskh: boolean;
  onPress: () => void;
  testID?: string;
};

/** One answer option (Question.dc.html): letter badge, text, and after answering its colour and mark. */
export function OptionButton({
  letter,
  text,
  state,
  mark,
  chosen,
  disabled,
  naskh,
  onPress,
  testID,
}: OptionButtonProps) {
  const { t } = useTranslation();
  const look = LOOK[state];
  const label = t('practice.optionLabel', { letter, text: plainText(text) });
  return (
    <Tap
      testID={testID}
      label={mark ? `${label}, ${mark}` : label}
      selected={chosen}
      disabled={disabled}
      onPress={onPress}
      className={`flex-row items-center gap-3 rounded-2xl px-3.5 py-2 ${look.box}`}
      style={{ minHeight: 56, borderWidth: state === 'idle' ? 1 : 1.5 }}
    >
      <View
        className={`items-center justify-center rounded-full ${look.badge}`}
        style={{ width: 30, height: 30 }}
      >
        <AppText weight="semibold" size={13} className={look.badgeText}>
          {letter}
        </AppText>
      </View>
      <View className="flex-1">
        <RichTextView text={text} size={16} weight="medium" naskh={naskh} />
      </View>
      {mark ? (
        <AppText weight="semibold" size={12} className={look.mark}>
          {mark}
        </AppText>
      ) : null}
    </Tap>
  );
}
