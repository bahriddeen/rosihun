import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Cover } from '@/components/Cover';
import { ProgressBar } from '@/components/ProgressBar';

import { useLayout } from '@/lib/layout';

import type { LibraryBook } from '../library/library';
import { lessonNumberLabel, lessonTitle } from '../library/library';
import type { ContinueTarget } from './home';
import { openBook } from './openBook';

export type ContinueCardProps = {
  target: ContinueTarget;
  book: LibraryBook | undefined;
  /** Tablet: bigger cover and two buttons (Tab-Home.dc.html). */
  large?: boolean;
};

/** "Continue reading" — or, on the first run, "Start reading" Quduri. */
export function ContinueCard({ target, book, large = false }: ContinueCardProps) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  // The split view needs a wide screen; an upright tablet or a phone on its side opens the book page.
  const layout = useLayout();
  const lesson = target.lesson;
  const lessonLine = lesson
    ? `${lessonNumberLabel(lesson, t)} · ${lessonTitle(lesson, language)}`
    : '';
  const kicker = target.kind === 'continue' ? t('home.continue') : t('home.startReading');
  const title = book?.book.titles[language] ?? '';
  const percent = target.kind === 'continue' ? Math.round(target.progress * 100) : null;
  const open = () =>
    router.push({ pathname: '/reader/[chapterId]', params: { chapterId: target.chapterId } });

  const body = (
    <>
      <AppText weight="semibold" size={large ? 12 : 11} className="text-primary">
        {kicker}
      </AppText>
      <AppText weight="semibold" size={large ? 22 : 17} className="mt-1 text-ink" numberOfLines={2}>
        {title}
      </AppText>
      <AppText size={large ? 15 : 13} className="mt-0.5 text-ink2" numberOfLines={2}>
        {lessonLine}
      </AppText>
      <View className="flex-1" />
      {percent === null ? null : (
        <View className="flex-row items-center" style={{ gap: 10, marginTop: large ? 16 : 10 }}>
          <View className="flex-1">
            <ProgressBar
              value={target.kind === 'continue' ? target.progress : 0}
              label={`${percent}%`}
              height={large ? 8 : 6}
            />
          </View>
          <AppText weight="semibold" size={large ? 13 : 12} className="text-ink2">
            {`${percent}%`}
          </AppText>
        </View>
      )}
    </>
  );

  if (!large) {
    return (
      <Card
        onPress={open}
        label={`${kicker}: ${title}, ${lessonLine}`}
        padding={14}
        style={{ marginTop: 18 }}
      >
        <View className="flex-row" style={{ gap: 14 }}>
          <Cover bookId={target.bookId} width={72} />
          <View className="flex-1">{body}</View>
        </View>
      </Card>
    );
  }
  return (
    <Card padding={20} style={{ borderRadius: 24, flexGrow: 1 }}>
      <View className="flex-row" style={{ gap: 22 }}>
        <Cover bookId={target.bookId} width={132} />
        <View className="flex-1">
          {body}
          {/* Wraps on narrow wide screens (a phone in landscape) instead of cutting "Lessons" off. */}
          <View className="flex-row flex-wrap" style={{ gap: 10, marginTop: 16 }}>
            <Button
              label={
                target.kind === 'continue' ? t('home.continueReading') : t('home.startReading')
              }
              onPress={open}
              size="lg"
            />
            <Button
              label={t('home.lessons')}
              variant="secondary"
              size="lg"
              onPress={() => (book ? openBook(book, layout) : undefined)}
              disabled={!book}
            />
          </View>
        </View>
      </View>
    </Card>
  );
}
