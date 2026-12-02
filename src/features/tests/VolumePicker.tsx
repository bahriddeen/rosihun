import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import type { Topic } from '@/content/schema/tests';
import { useColors } from '@/theme/useColors';

import { BOOK_STYLES } from '../library/bookStyles';
import { paywallHref } from '../premium/access';
import { VOLUMES, volumeLessonRange } from './builder';

export type VolumePickerProps = {
  topics: readonly Topic[];
  selected: readonly number[];
  isOpen: (volume: number) => boolean;
  onToggle: (volume: number) => void;
  /** Phone: chips in a row; tablet: a list. */
  layout: 'row' | 'list';
};

function MiniCover() {
  return (
    <View
      style={{ width: 20, height: 28, borderRadius: 3, backgroundColor: BOOK_STYLES.quduri.color }}
    />
  );
}

function rangeLabel(t: TFunction, topics: readonly Topic[], volume: number): string | null {
  const range = volumeLessonRange(topics, volume);
  if (!range) return null;
  return range.from === range.to
    ? t('home.lessonLabel', { n: range.from })
    : t('tests.volumeRange', range);
}

/** Step 1: the four Quduri test volumes; volume 1 is free, the others open with Premium (§8 Q2). */
export function VolumePicker({ topics, selected, isOpen, onToggle, layout }: VolumePickerProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const list = layout === 'list';
  const items = VOLUMES.map((volume) => {
    const name = t('tests.volume', { n: volume });
    const range = rangeLabel(t, topics, volume);
    if (!isOpen(volume)) {
      return (
        <Tap
          key={volume}
          label={t('tests.volumeLocked', { volume: name })}
          onPress={() => router.push(paywallHref({ kind: 'volume', volume }))}
          className="flex-row items-center border border-line bg-surface2"
          style={{
            height: list ? 52 : 40,
            borderRadius: 12,
            paddingStart: 6,
            paddingEnd: 12,
            gap: 8,
          }}
        >
          <Icon name="lock" size={15} tone="accentInk" />
          <MiniCover />
          <AppText weight="medium" size={14} className="text-accent-ink" numberOfLines={1}>
            {name}
          </AppText>
        </Tap>
      );
    }
    const on = selected.includes(volume);
    return (
      <Tap
        key={volume}
        label={range ? `${name}, ${range}` : name}
        role="checkbox"
        checked={on}
        onPress={() => onToggle(volume)}
        className={`flex-row items-center ${on ? 'bg-primary-tint' : 'bg-surface'}`}
        style={{
          height: list ? 52 : 40,
          borderRadius: 12,
          borderWidth: on ? 1.5 : 1,
          borderColor: on ? colors.primary : colors.line,
          paddingStart: 6,
          paddingEnd: 12,
          gap: 8,
        }}
      >
        <MiniCover />
        <View className={list ? 'flex-1' : undefined}>
          <AppText
            weight={on ? 'semibold' : 'medium'}
            size={14}
            className={on ? 'text-primary' : 'text-ink'}
            numberOfLines={1}
          >
            {name}
          </AppText>
          {list && range ? (
            <AppText size={12} className="text-ink2" numberOfLines={1}>
              {range}
            </AppText>
          ) : null}
        </View>
        {list && on ? <Icon name="check" size={18} tone="primary" /> : null}
      </Tap>
    );
  });
  if (list) return <View style={{ gap: 8, marginTop: 8 }}>{items}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 8 }}
      style={{ marginHorizontal: -20 }}
    >
      {items}
    </ScrollView>
  );
}
