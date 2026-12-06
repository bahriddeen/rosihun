import { fireEvent, screen } from '@testing-library/react-native';

import { renderRoutes } from '@/test-utils/router';

import type { Lesson } from '../library';
import type { LessonStatus } from '../readingStatus';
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

const routes = (locked: boolean, status: LessonStatus = 'todo', withTests = true) => ({
  index: () => <LessonRow lesson={lesson(locked)} withTests={withTests} status={status} />,
  tests: () => null,
  paywall: () => null,
});

describe('LessonRow', () => {
  test.each([
    ['done', 'Öqildi · 0 / 40 yeçilgan'],
    ['current', 'Hozir öqilmoqda · 0 / 40 yeçilgan'],
    ['todo', 'Hali boşlanmagan'],
  ] as const)('%s: the dot and the line under the title', async (status, meta) => {
    await renderRoutes(routes(false, status));
    expect(screen.getByText(meta)).toBeTruthy();
    expect(screen.getByTestId(`lesson-dot-${status}`)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: new RegExp(`Nikoh kitobi, ${meta.split(' · ')[0]}`) }),
    ).toBeTruthy();
  });

  test('a commentary lesson (no tests) still says whether it was read', async () => {
    await renderRoutes(routes(false, 'done', false));
    expect(screen.getByText('Öqildi')).toBeTruthy();
  });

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
