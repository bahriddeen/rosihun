import { fireEvent, screen } from '@testing-library/react-native';

import { usePractice } from '@/stores/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { practiceSession } from '@/test-utils/practiceSession';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { AnswersScreen } from '../AnswersScreen';
import type { PracticeQuestion } from '../practice';

const db = fixtureContentDb();
afterAll(() => db.close());
const asked = (n: number): PracticeQuestion => ({
  id: `q${n}`,
  source: 'quduri',
  topic: { id: 'quduri-k01', label: 'Tahorat kitobi', icon: null },
  text: [{ text: `Savol ${n}` }],
  options: [[{ text: `Alif ${n}` }], [{ text: `Be ${n}` }], [{ text: 'Te' }], [{ text: 'Se' }]],
  answer: 0,
  explanation: null,
  passage: {
    text: 'وَالْمَفْرُوضُ',
    link: { chapterId: 'quduri-k01-1', paragraphIds: ['quduri-k01-p0003'] },
  },
  commentary: null,
});

const routes = {
  'practice/answers': AnswersScreen,
  'practice/result': () => null,
  'reader/[chapterId]': () => null,
  tests: () => null,
};

beforeEach(() => usePractice.setState({ session: null }));

describe('AnswersScreen', () => {
  test('every question with its options marked right, wrong and missed', async () => {
    usePractice.setState({
      session: practiceSession({
        mode: 'exam',
        questions: [asked(1), asked(2), asked(3)],
        answers: [0, 1, null],
        finishedAt: 5_000,
      }),
    });
    await renderRoutes(routes, { db, initialUrl: '/practice/answers' });
    expect(await screen.findByText('Savol 1')).toBeTruthy();
    expect(screen.getByText('Savol 3')).toBeTruthy();
    expect(screen.getByTestId('q1-option-0-correct')).toBeTruthy();
    expect(screen.getByTestId('q2-option-1-wrong')).toBeTruthy();
    expect(screen.getByTestId('q2-option-0-correct')).toBeTruthy();
    expect(screen.getByTestId('q3-option-0-missed')).toBeTruthy();
    expectEveryPressableLabelled(screen);
    await fireEvent.press(screen.getAllByRole('link', { name: /Kitobda öqiş/ })[0]!);
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('without a finished test: an empty state', async () => {
    await renderRoutes(routes, { db, initialUrl: '/practice/answers' });
    expect(await screen.findByText('Hozir test yöq')).toBeTruthy();
  });
});
