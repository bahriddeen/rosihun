import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import type { PracticeSession } from '@/stores/practice';
import type { ColorToken } from '@/theme/tokens';
import { useColors } from '@/theme/useColors';

type ItemState = 'answered' | 'current' | 'unanswered';
type Look = { backgroundColor: string; borderColor: string; color: string };

/** Tab-Question.dc.html: the current number solid green, answered ones pale green with a soft edge. */
const looks = (c: Record<ColorToken, string>): Record<ItemState, Look> => ({
  // "73" is 45 % opacity: the design's #8DB8A8 edge, from the primary colour.
  answered: { backgroundColor: c.primaryTint, borderColor: `${c.primary}73`, color: c.primary },
  current: { backgroundColor: c.primary, borderColor: c.primary, color: c.onPrimary },
  unanswered: { backgroundColor: c.surface, borderColor: c.line, color: c.ink2 },
});

const SIZE = 44;

/**
 * The exam's question numbers (Tab-Question.dc.html): answered, current, unanswered, and a flag on
 * those marked "come back later". Tapping a number opens that question.
 */
export function QuestionMap({
  session,
  onPick,
}: {
  session: PracticeSession;
  onPick: (index: number) => void;
}) {
  const { t } = useTranslation();
  const look = looks(useColors());
  const states: ItemState[] = session.questions.map((_, i) =>
    i === session.index ? 'current' : session.answers[i] !== null ? 'answered' : 'unanswered',
  );
  return (
    <View>
      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
        {states.map((state, i) => {
          const flagged = session.flags[i] === true;
          const n = i + 1;
          const label = [t('exam.questionN', { n }), t(`exam.${state}`)]
            .concat(flagged ? [t('exam.flagged')] : [])
            .join(', ');
          return (
            <Tap
              key={i}
              testID={`map-${n}`}
              label={label}
              onPress={() => onPick(i)}
              className="items-center justify-center rounded-xl"
              style={{
                width: SIZE,
                height: SIZE,
                borderWidth: 1,
                backgroundColor: look[state].backgroundColor,
                borderColor: look[state].borderColor,
              }}
            >
              <AppText weight="semibold" size={14} style={{ color: look[state].color }}>
                {n}
              </AppText>
              {flagged ? (
                <View className="absolute" style={{ top: 2, end: 2 }}>
                  <Icon name="flag" size={11} tone="accent" />
                </View>
              ) : null}
            </Tap>
          );
        })}
      </View>
      <View style={{ gap: 6, marginTop: 14 }}>
        {(['answered', 'current', 'unanswered'] as const).map((state) => (
          <View key={state} className="flex-row items-center" style={{ gap: 8 }}>
            <View
              className="rounded"
              style={{
                width: 14,
                height: 14,
                borderWidth: 1,
                backgroundColor: look[state].backgroundColor,
                borderColor: look[state].borderColor,
              }}
            />
            <AppText size={12} className="text-ink2">
              {t(`exam.${state}`)}
            </AppText>
          </View>
        ))}
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Icon name="flag" size={14} tone="accent" />
          <AppText size={12} className="text-ink2">
            {t('exam.flagged')}
          </AppText>
        </View>
      </View>
    </View>
  );
}
