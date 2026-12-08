import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { ProgressBar } from '@/components/ProgressBar';
import type { Topic } from '@/content/schema/tests';
import { useColors } from '@/theme/useColors';

import { BOOK_STYLES } from '../library/bookStyles';

export type TopicPickerProps = {
  topics: readonly Topic[];
  volumes: readonly number[];
  topicIds: readonly string[];
  onToggleTopic: (topicId: string) => void;
  onSelectAll: (volume: number) => void;
  onClear: (volume: number) => void;
  /** Topic → questions solved. */
  solved: ReadonlyMap<string, number>;
  /** "Only unsolved" is on: each topic counts the questions left to solve. */
  onlyUnsolved: boolean;
};

/** Step 2: the topics of each chosen volume, with "X / N solved". */
export function TopicPicker({
  topics,
  volumes,
  topicIds,
  onToggleTopic,
  onSelectAll,
  onClear,
  solved,
  onlyUnsolved,
}: TopicPickerProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  if (volumes.length === 0) {
    return (
      <AppText size={14} className="text-ink2" style={{ marginTop: 12 }}>
        {t('tests.chooseVolume')}
      </AppText>
    );
  }
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      {volumes.map((volume) => {
        const own = topics.filter((topic) => topic.volume === volume);
        const chosen = own.filter((topic) => topicIds.includes(topic.id)).length;
        const all = chosen === own.length && own.length > 0;
        return (
          <View
            key={volume}
            className="border border-line bg-surface"
            style={{ borderRadius: 16, overflow: 'hidden' }}
          >
            <View
              className="flex-row items-center justify-between"
              style={{ paddingVertical: 10, paddingHorizontal: 14, gap: 8 }}
            >
              {/* Shrinks (the count wraps) so "Select all" stays whole in a narrow column. */}
              <View className="flex-row items-center" style={{ gap: 10, flexShrink: 1 }}>
                <View
                  style={{
                    width: 22,
                    height: 30,
                    borderRadius: 3,
                    backgroundColor: BOOK_STYLES.quduri.color,
                  }}
                />
                <View style={{ flexShrink: 1 }}>
                  <AppText weight="semibold" size={15} className="text-ink">
                    {t('tests.volume', { n: volume })}
                  </AppText>
                  <AppText size={12} className="text-ink2">
                    {t('tests.topicsSelected', { selected: chosen, total: own.length })}
                  </AppText>
                </View>
              </View>
              <Tap
                label={`${all ? t('tests.clearAll') : t('tests.selectAll')}: ${t('tests.volume', { n: volume })}`}
                onPress={() => (all ? onClear(volume) : onSelectAll(volume))}
                style={{ paddingHorizontal: 4, height: 32, justifyContent: 'center' }}
              >
                <AppText weight="semibold" size={13} className="text-primary">
                  {all ? t('tests.clearAll') : t('tests.selectAll')}
                </AppText>
              </Tap>
            </View>
            {own.map((topic) => {
              const on = topicIds.includes(topic.id);
              const title = topic.titles[language];
              const done = Math.min(solved.get(topic.id) ?? 0, topic.questionCount);
              const left = onlyUnsolved ? topic.questionCount - done : topic.questionCount;
              const available = t('tests.available', { count: left });
              const complete = topic.questionCount > 0 && done === topic.questionCount;
              const solvedText = complete
                ? t('tests.completed')
                : t('tests.solved', { solved: done, total: topic.questionCount });
              return (
                <Tap
                  key={topic.id}
                  label={`${title}, ${available}`}
                  role="checkbox"
                  checked={on}
                  onPress={() => onToggleTopic(topic.id)}
                  className="flex-row items-center border-t border-line"
                  style={{ gap: 12, paddingVertical: 9, paddingHorizontal: 14 }}
                >
                  <View
                    className="items-center justify-center"
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 5,
                      borderWidth: on ? 0 : 1.5,
                      borderColor: colors.lineStrong,
                      backgroundColor: on ? colors.primary : 'transparent',
                    }}
                  >
                    {on ? <Icon name="check" size={14} tone="onPrimary" /> : null}
                  </View>
                  <View className="flex-1">
                    <AppText weight="medium" size={14} className="text-ink">
                      {title}
                    </AppText>
                    <View className="flex-row items-center" style={{ gap: 8, marginTop: 5 }}>
                      <View className="flex-1">
                        <ProgressBar
                          value={topic.questionCount > 0 ? done / topic.questionCount : 0}
                          label={solvedText}
                          tone={complete ? 'correct' : 'primary'}
                        />
                      </View>
                      <AppText size={11} className="text-ink2">
                        {solvedText}
                      </AppText>
                    </View>
                  </View>
                  <AppText
                    weight="semibold"
                    size={13}
                    className={left === 0 ? 'text-ink2' : 'text-ink'}
                    style={{ minWidth: 40, textAlign: 'right' }}
                  >
                    {available}
                  </AppText>
                </Tap>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
