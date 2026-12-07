import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { isolate } from '@/lib/bidi';
import { usePractice } from '@/stores/practice';
import { practiceSession } from '@/test-utils/practiceSession';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import type { PracticeQuestion, PracticeTopic } from '../practice';
import { ResultScreen } from '../ResultScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const NAMOZ = { id: 'quduri-k02', label: 'Namoz kitobi', icon: null };
const TAHORAT = { id: 'quduri-k01', label: 'Tahorat kitobi', icon: null };

const asked = (id: string, topic: PracticeTopic): PracticeQuestion => ({
  id,
  source: 'quduri',
  topic,
  text: [{ text: id }],
  options: [[{ text: 'a' }], [{ text: 'b' }], [{ text: 'c' }], [{ text: 'd' }]],
  answer: 0,
  explanation: null,
  passage: null,
  commentary: null,
});

const FIVE = [
  asked('q1', NAMOZ),
  asked('q2', NAMOZ),
  asked('q3', NAMOZ),
  asked('q4', TAHORAT),
  asked('q5', TAHORAT),
];

function finished(
  questions: PracticeQuestion[],
  answers: (number | null)[],
  chapter: FiqhChapter | null = null,
) {
  usePractice.setState({
    session: practiceSession({
      kind: chapter ? 'fiqh' : 'quduri',
      chapter,
      questions,
      answers,
      index: questions.length - 1,
      startedAt: 1_000,
      finishedAt: 1_000 + (9 * 60 + 24) * 1000,
    }),
  });
}

const routes = {
  index: () => null,
  tests: () => null,
  'practice/index': () => null,
  'practice/result': ResultScreen,
  'reader/[chapterId]': () => null,
  'fiqh/[chapter]/index': () => null,
  'fiqh/[chapter]/tables': () => null,
};
const open = () => renderRoutes(routes, { db, initialUrl: '/practice/result' });

beforeEach(() => {
  clearContentQueryCache();
  usePractice.setState({ session: null });
});

describe('ResultScreen', () => {
  test('score, message, counts and time taken', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    expect(await screen.findByText('60%')).toBeTruthy();
    expect(screen.getByText('Yaxşi natija!')).toBeTruthy();
    expect(screen.getByText('5 ta savoldan 3 tasiga töğri javob berdingiz')).toBeTruthy();
    expect(screen.getByLabelText('3 töğri, 1 xato, 1 ötkazilgan')).toBeTruthy();
    expect(screen.getByText('9:24')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('the weak topic gets "Review", which opens its first chapter in the reader', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    expect(await screen.findByText('Namoz kitobi')).toBeTruthy();
    expect(screen.getByText(isolate('3/3 · 100%'))).toBeTruthy();
    expect(screen.getByText(isolate('0/2 · 0%'))).toBeTruthy();
    expect(screen.getAllByText('Takrorlang')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Tahorat kitobi: takrorlang' }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('"Review wrong & skipped" counts them and starts a test of just those', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Xato va ötkazilganlarni köriş · 2' }),
    );
    expect(screen).toHavePathname('/practice');
    expect(usePractice.getState().session?.questions.map((q) => q.id)).toEqual(['q4', 'q5']);
    expect(usePractice.getState().session?.finishedAt).toBeNull();
  });

  test('all right: the top message and no mistakes button', async () => {
    finished(FIVE, [0, 0, 0, 0, 0]);
    await open();
    expect(await screen.findByText('Barakalla!')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Xato va ötkazilganlarni/ })).toBeNull();
    expect(screen.queryByText('Takrorlang')).toBeNull();
  });

  test('under half: "keep going"', async () => {
    finished(FIVE, [1, 1, 1, 0, null]);
    await open();
    expect(await screen.findByText('Maşq qilişda davom eting')).toBeTruthy();
  });

  test('a fiqh chapter: the weak topic reviews the table', async () => {
    const camel = { id: 'deve', label: 'Tuya', icon: '🐪' };
    finished([asked('z1', camel), asked('z2', camel)], [1, 0], 'zakat');
    await open();
    expect(await screen.findByText('🐪')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tuya: jadvalni takrorlang' }));
    expect(screen).toHavePathname('/fiqh/zakat/tables');
  });

  test('New test goes back to Tests, Home to Home', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Yangi test' }));
    expect(screen).toHavePathname('/tests');
  });

  test('Home', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Boş sahifa' }));
    expect(screen).toHavePathname('/');
  });

  test('Arabic: the scores keep their left-to-right order', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await renderRoutes(routes, { db, initialUrl: '/practice/result', language: 'ar' });
    expect(await screen.findByText('\u20680/2 · 0٪\u2069')).toBeTruthy();
  });

  test('without a finished test: an empty state leading to Tests', async () => {
    await open();
    expect(await screen.findByText('Natija yöq')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Testlarga' }));
    expect(screen).toHavePathname('/tests');
  });
});
