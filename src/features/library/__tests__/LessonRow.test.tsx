import { fireEvent, screen } from '@testing-library/react-native';

import { renderRoutes } from '@/test-utils/router';

import type { Lesson } from '../library';
import { LessonRow } from '../LessonRow';

const lesson = (testLocked: boolean): Lesson => ({
  kitabId: 'quduri-k10',
  number: 10,
  arabicTitle: 'كِتَابُ النِّكَاحِ',
  title: { uz: 'Nikoh kitobi', tr: "Kitâbü'n-Nikâh", ar: 'كِتَابُ النِّكَاحِ' },
  firstChapterId: 'quduri-k10-1',
  chapterIds: ['quduri-k10-1'],
  topicId: 'quduri-k10',
  questionCount: 40,
  volume: 2,
  testLocked,
});

const routes = (locked: boolean) => ({
  index: () => <LessonRow lesson={lesson(locked)} withTests />,
  tests: () => null,
  paywall: () => null,
});

describe('LessonRow', () => {
  test('a lesson whose test volume is locked: the question chip opens the paywall for that volume', async () => {
    await renderRoutes(routes(true));
    await fireEvent.press(screen.getByRole('button', { name: /40 savol/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'volume:2' });
  });

  test('an open volume: the chip opens the test builder on the topic', async () => {
    await renderRoutes(routes(false));
    await fireEvent.press(screen.getByRole('button', { name: /40 savol/ }));
    expect(screen).toHaveSearchParams({ topic: 'quduri-k10' });
  });
});
