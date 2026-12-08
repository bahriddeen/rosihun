import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { lastAttempt } from '@/db/attempts';
import { useUserQuery } from '@/db/userQuery';
import { fiqhPracticeQuestions } from '@/features/practice/fiqhSession';
import { percentText } from '@/features/stats/useUserStats';
import { isolate } from '@/lib/bidi';
import { reportError } from '@/lib/reportError';
import { usePractice } from '@/stores/practice';

import { ChapterPage } from './ChapterPage';
import { deviceEmoji } from './emoji';
import { type QuestionCategory, testCategories } from './questions';
import { createRng, randomSeed } from './rng';

const COUNTS = ['10', '20', '30', '50'] as const;
type Count = (typeof COUNTS)[number];
const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function TopicTile({
  topic,
  on,
  wide,
  onPress,
}: {
  topic: QuestionCategory;
  on: boolean;
  wide: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      role="checkbox"
      label={topic.name}
      checked={on}
      onPress={onPress}
      className={`flex-row items-center gap-2.5 rounded-[14px] px-2.5 ${on ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
      style={{ minHeight: 52, borderWidth: on ? 1.5 : 1, width: wide ? '100%' : '48.5%' }}
    >
      <View
        className={`items-center justify-center rounded-[10px] ${on ? 'bg-surface' : 'bg-surface2'}`}
        style={{ width: 32, height: 32 }}
      >
        <AppText size={17}>{deviceEmoji(topic.icon)}</AppText>
      </View>
      <View className="flex-1 py-1.5">
        <AppText weight="medium" size={14} className="text-ink">
          {topic.name}
        </AppText>
      </View>
      {on ? <Icon name="check" size={18} tone="primary" /> : null}
    </Tap>
  );
}

/** The chapter's newest saved test ("16 / 20 · 80%"), with "View" leading to the history. */
function LastResult({ chapter }: { chapter: FiqhChapter }) {
  const { t } = useTranslation();
  const last = useUserQuery(`fiqh:last:${chapter}`, (db) =>
    lastAttempt(db, { kind: 'fiqh', chapter }),
  );
  const attempt = last.status === 'ready' ? last.data : null;
  return (
    <View className="mt-5 flex-row items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3">
      <View
        className="items-center justify-center rounded-full bg-primary-tint"
        style={{ width: 40, height: 40 }}
      >
        <Icon name="trophy" size={20} tone="primary" />
      </View>
      <View className="flex-1">
        <AppText weight="semibold" size={15} className="text-ink">
          {t('fiqh.test.lastResult')}
        </AppText>
        {last.status === 'loading' ? null : (
          <AppText size={12} className="mt-0.5 text-ink2">
            {attempt
              ? t('fiqh.test.lastResultValue', {
                  fraction: isolate(`${attempt.correct} / ${attempt.total}`),
                  percent: percentText(attempt.percent),
                })
              : t('fiqh.test.lastResultNone')}
          </AppText>
        )}
      </View>
      {attempt ? (
        <Button
          label={t('fiqh.test.view')}
          variant="secondary"
          onPress={() => router.push('/history')}
        />
      ) : null}
    </View>
  );
}

function ChapterTest({ chapter }: { chapter: FiqhChapter }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const insets = useSafeAreaInsets();
  const topics = testCategories(chapter, language);
  const [selected, setSelected] = useState<string[]>(() => topics.map((topic) => topic.key));
  const [count, setCount] = useState<Count>('20');
  const all = selected.length === topics.length;
  // Some topics run out of new questions (Najasat's "Other" makes 14): the test is built here with
  // the seed Start will use, so the button promises exactly the questions the test gets.
  const [seed, setSeed] = useState(randomSeed);
  const questions = useMemo(() => {
    try {
      return fiqhPracticeQuestions(chapter, selected, language, Number(count), createRng(seed))
        .length;
    } catch (error) {
      reportError(error, 'fiqh.count');
      return Number(count);
    }
  }, [chapter, selected, language, count, seed]);
  // One test per tap: a second tap while the first is opening is ignored, until this screen shows again.
  const starting = useRef(false);
  useFocusEffect(
    useCallback(() => {
      starting.current = false;
    }, []),
  );
  const start = () => {
    if (selected.length === 0 || starting.current) return;
    starting.current = true;
    try {
      usePractice.getState().startFiqh(chapter, selected, Number(count), language, createRng(seed));
      setSeed(randomSeed()); // the next test gets new numbers
      router.push('/practice');
    } catch (error) {
      starting.current = false;
      reportError(error, 'fiqh.start');
    }
  };
  const toggle = (key: string) =>
    setSelected((keys) =>
      keys.includes(key)
        ? keys.filter((k) => k !== key)
        : topics.map((topic) => topic.key).filter((k) => k === key || keys.includes(k)),
    );

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
      >
        <View style={COLUMN}>
          <View className="flex-row items-center justify-between">
            <AppText weight="semibold" size={13} className="text-ink2">
              {t('fiqh.test.topics', { selected: selected.length, total: topics.length })}
            </AppText>
            <Tap
              label={all ? t('fiqh.test.clearAll') : t('fiqh.test.selectAll')}
              onPress={() => setSelected(all ? [] : topics.map((topic) => topic.key))}
              className="justify-center px-0.5"
              style={{ minHeight: 32 }}
            >
              <AppText weight="semibold" size={13} className="text-primary">
                {all ? t('fiqh.test.clearAll') : t('fiqh.test.selectAll')}
              </AppText>
            </Tap>
          </View>
          <View className="mt-2 flex-row flex-wrap justify-between" style={{ rowGap: 8 }}>
            {topics.map((topic, i) => (
              <TopicTile
                key={topic.key}
                topic={topic}
                on={selected.includes(topic.key)}
                // An odd last tile takes the whole row, as in Q-Test.dc.html.
                wide={i === topics.length - 1 && topics.length % 2 === 1}
                onPress={() => toggle(topic.key)}
              />
            ))}
          </View>
          <View className="mt-3 flex-row items-start gap-2.5 rounded-[14px] bg-surface2 px-3.5 py-3">
            <Icon name="refresh" size={18} tone="ink2" />
            <AppText size={13} leading={1.5} className="flex-1 text-ink2">
              {t('fiqh.test.newNumbers')}
            </AppText>
          </View>
          <AppText weight="semibold" size={13} className="mt-5 text-ink2">
            {t('fiqh.test.count')}
          </AppText>
          <View className="mt-2">
            <Segmented
              label={t('fiqh.test.count')}
              value={count}
              onChange={setCount}
              options={COUNTS.map((value) => ({ value, label: value }))}
            />
          </View>
          <LastResult chapter={chapter} />
        </View>
      </ScrollView>
      <View
        className="border-t border-line bg-bg px-5 pt-3"
        style={{ paddingBottom: Math.max(12, insets.bottom) }}
      >
        <View style={COLUMN}>
          <Button
            label={
              selected.length > 0
                ? t('tests.start', { count: questions })
                : t('fiqh.test.chooseTopic')
            }
            size="lg"
            disabled={selected.length === 0}
            onPress={start}
            block
          />
        </View>
      </View>
    </View>
  );
}

/** A fiqh chapter's test settings (Q-Test.dc.html): topics, question count, Start. */
export function ChapterTestScreen() {
  return <ChapterPage active="test">{(chapter) => <ChapterTest chapter={chapter} />}</ChapterPage>;
}
