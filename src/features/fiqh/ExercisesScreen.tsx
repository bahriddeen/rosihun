import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { FIQH_COLORS } from '@/theme/tokens';

import { ChapterPage } from './ChapterPage';

type Exercise = 'workshop' | 'matching' | 'sorting' | 'truefalse' | 'flashcards' | 'competition';

/** The six exercises of Q-Mashqlar.dc.html, with the design's icon colours. */
const EXERCISES: { key: Exercise; icon: IconName; box: string; color: string | null }[] = [
  { key: 'workshop', icon: 'calculator', box: 'bg-primary-tint', color: null },
  { key: 'matching', icon: 'link', box: 'bg-surface2', color: FIQH_COLORS.fasting },
  { key: 'sorting', icon: 'folder', box: 'bg-surface2', color: FIQH_COLORS.najasat },
  { key: 'truefalse', icon: 'bolt', box: 'bg-surface2', color: null },
  { key: 'flashcards', icon: 'cards', box: 'bg-surface2', color: FIQH_COLORS.fasting },
  { key: 'competition', icon: 'trophy', box: 'bg-primary-tint', color: null },
];

function Exercises({ chapter }: { chapter: FiqhChapter }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Exercise | null>(null);
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 }}
    >
      <View style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}>
        <AppText size={14} leading={1.5} className="text-ink2">
          {t('fiqh.exercises.intro')}
        </AppText>
        <View className="mt-3.5 flex-row flex-wrap justify-between" style={{ rowGap: 10 }}>
          {EXERCISES.map(({ key, icon, box, color }) => {
            const title = t(`fiqh.exercises.${key}`);
            const body = t(`fiqh.exercises.${key}Body`);
            return (
              <Tap
                key={key}
                label={`${title}. ${body}`}
                onPress={() => setOpen(key)}
                className="rounded-[18px] border border-line bg-surface p-3.5"
                style={{ width: '48.5%', minHeight: 148 }}
              >
                <View
                  className={`items-center justify-center rounded-xl ${box}`}
                  style={{ width: 40, height: 40 }}
                >
                  {color ? (
                    <Icon name={icon} size={20} color={color} />
                  ) : (
                    <Icon
                      name={icon}
                      size={20}
                      tone={key === 'truefalse' ? 'accentInk' : 'primary'}
                    />
                  )}
                </View>
                <AppText weight="semibold" size={15} leading={1.3} className="mt-3 text-ink">
                  {title}
                </AppText>
                <AppText size={12} leading={1.45} className="mt-1 text-ink2">
                  {body}
                </AppText>
              </Tap>
            );
          })}
        </View>
        {chapter === 'najasat' ? (
          <View className="mt-3.5 flex-row items-start gap-2.5 rounded-[14px] bg-surface2 px-3.5 py-3">
            <Icon name="info" size={18} tone="ink2" />
            <AppText size={13} leading={1.5} className="flex-1 text-ink2">
              {t('fiqh.exercises.matrixNote')}
            </AppText>
          </View>
        ) : null}
      </View>
      <Sheet
        visible={open !== null}
        onClose={() => setOpen(null)}
        title={open ? t(`fiqh.exercises.${open}`) : undefined}
      >
        {open ? (
          <StateView
            kind="soon"
            title={t('fiqh.exercises.soon')}
            body={t(`fiqh.exercises.${open}Body`)}
            compact
          />
        ) : null}
      </Sheet>
    </ScrollView>
  );
}

/** A fiqh chapter's exercises (Q-Mashqlar.dc.html): six cards; the exercises themselves are Phase 4. */
export function ExercisesScreen() {
  return (
    <ChapterPage active="exercises">{(chapter) => <Exercises chapter={chapter} />}</ChapterPage>
  );
}
