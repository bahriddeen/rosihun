import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/icons';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { exerciseResults } from '@/db/stats';
import { useUserQuery } from '@/db/userQuery';
import type { ColorToken } from '@/theme/tokens';

import { ChapterPage } from './ChapterPage';
import { type ExerciseKind, exercisesOf } from './exercises/data';

/** The exercises' tiles (Q-Mashqlar.dc.html), with the design's tile and icon colours. */
const TILES: Record<ExerciseKind, { icon: IconName; box: string; tone: ColorToken }> = {
  workshop: { icon: 'calculator', box: 'bg-primary-tint', tone: 'primary' },
  rulings: { icon: 'table', box: 'bg-primary-tint', tone: 'primary' },
  matching: { icon: 'link', box: 'bg-blue-tint', tone: 'blueInk' },
  sorting: { icon: 'folder', box: 'bg-red-tint', tone: 'redInk' },
  truefalse: { icon: 'bolt', box: 'bg-surface2', tone: 'accentInk' },
  flashcards: { icon: 'cards', box: 'bg-blue-tint', tone: 'blueInk' },
  competition: { icon: 'trophy', box: 'bg-primary-tint', tone: 'primary' },
};

function Exercises({ chapter }: { chapter: FiqhChapter }) {
  const { t } = useTranslation();
  const results = useUserQuery(`fiqh:exercises:${chapter}`, (db) => exerciseResults(db, chapter));
  const bests = results.status === 'ready' ? results.data : null;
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
          {exercisesOf(chapter).map((kind) => {
            const { icon, box, tone } = TILES[kind];
            const title = t(`fiqh.exercises.${kind}`);
            const body = t(`fiqh.exercises.${kind}Body`);
            const best = bests?.get(kind)?.best;
            const bestText = best === undefined ? null : t('fiqh.best', { value: best });
            return (
              <Tap
                key={kind}
                label={[title, body, bestText].filter(Boolean).join('. ')}
                onPress={() =>
                  router.push({
                    pathname: '/fiqh/[chapter]/exercise/[kind]',
                    params: { chapter, kind },
                  })
                }
                className="rounded-[18px] border border-line bg-surface p-3.5"
                style={{ width: '48.5%', minHeight: 148 }}
              >
                <View
                  className={`items-center justify-center rounded-xl ${box}`}
                  style={{ width: 40, height: 40 }}
                >
                  <Icon name={icon} size={20} tone={tone} />
                </View>
                <AppText weight="semibold" size={15} leading={1.3} className="mt-3 text-ink">
                  {title}
                </AppText>
                <AppText size={12} leading={1.45} className="mt-1 text-ink2">
                  {body}
                </AppText>
                {bestText ? (
                  <AppText weight="semibold" size={12} className="mt-2 text-primary">
                    {bestText}
                  </AppText>
                ) : null}
              </Tap>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

/** A fiqh chapter's exercises (Q-Mashqlar.dc.html): one tile per exercise, with its best result. */
export function ExercisesScreen() {
  return (
    <ChapterPage active="exercises">{(chapter) => <Exercises chapter={chapter} />}</ChapterPage>
  );
}
