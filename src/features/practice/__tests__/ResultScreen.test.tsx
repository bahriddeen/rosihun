import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import * as attempts from '@/db/attempts';
import { listAttempts, saveAttempt } from '@/db/attempts';
import * as errors from '@/lib/reportError';
import { memoryUserDb } from '@/test-utils/userDb';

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
import * as analytics from '@/lib/analytics/analytics';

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
  'practice/answers': () => null,
};
const open = (userDb?: Awaited<ReturnType<typeof memoryUserDb>>) =>
  renderRoutes(routes, { db, userDb, initialUrl: '/practice/result' });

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
    // The topic row and the wrong answer's topic both show the camel.
    expect((await screen.findAllByText('🐪')).length).toBeGreaterThan(0);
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
    // The whole line is isolated here; the Arabic translation isolates the fraction too.
    expect(await screen.findByText('\u2068\u20680/2\u2069 · 0٪\u2069')).toBeTruthy();
  });

  test('without a finished test: an empty state leading to Tests', async () => {
    await open();
    expect(await screen.findByText('Natija yöq')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Testlarga' }));
    expect(screen).toHavePathname('/tests');
  });
});

describe('Saving and comparing', () => {
  const previous = async (userDb: Awaited<ReturnType<typeof memoryUserDb>>, percent: number) =>
    saveAttempt(
      userDb,
      {
        kind: 'quduri',
        chapter: null,
        mode: 'practice',
        topicIds: ['quduri-k01'],
        total: 10,
        correct: percent / 10,
        wrong: 10 - percent / 10,
        skipped: 0,
        percent,
        timeLimitMs: null,
        timedOut: false,
        startedAt: 1,
        finishedAt: 2,
      },
      [],
    );

  test('the attempt is saved once', async () => {
    const track = jest.spyOn(analytics, 'track');
    const userDb = await memoryUserDb();
    finished(FIVE, [0, 0, 0, 2, null]);
    // Its own id: analytics count each test once per app run, and the other tests reuse session-1.
    usePractice.setState({ session: { ...usePractice.getState().session!, id: 'session-once' } });
    await open(userDb);
    await waitFor(() =>
      expect(usePractice.getState().session?.savedAttemptId).toBe('session-once'),
    );
    // A second result screen for the same test (opened twice, or remounted).
    usePractice.setState({
      session: { ...usePractice.getState().session!, savedAttemptId: null },
    });
    const second = await open(userDb);
    expect(await second.findByText('60%')).toBeTruthy();
    const rows = await listAttempts(userDb, {});
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: 'session-once',
      correct: 3,
      wrong: 1,
      skipped: 1,
      percent: 60,
    });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      'test_finished',
      expect.objectContaining({ kind: 'quduri', total: 5, percent: 60, review: false }),
    );
  });

  test('a test ended without a single answer is not saved, and says nothing about saving', async () => {
    const userDb = await memoryUserDb();
    finished(FIVE, [null, null, null, null, null]);
    await open(userDb);
    expect((await screen.findAllByText('0%')).length).toBeGreaterThan(0);
    expect(await listAttempts(userDb, {})).toHaveLength(0);
    expect(screen.queryByText('Natija saqlanmadi')).toBeNull();
  });

  test('an exam whose time ran out is saved even without answers', async () => {
    const userDb = await memoryUserDb();
    finished(FIVE, [null, null, null, null, null]);
    usePractice.setState({
      session: { ...usePractice.getState().session!, mode: 'exam', timedOut: true },
    });
    await open(userDb);
    await waitFor(async () => expect(await listAttempts(userDb, {})).toHaveLength(1));
  });

  test('80 % after 70 % shows "+10 %"; the first attempt shows no comparison', async () => {
    const userDb = await memoryUserDb();
    await previous(userDb, 70);
    finished(
      [...FIVE, ...FIVE].map((q, i) => ({ ...q, id: `q${i}` })),
      [0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    );
    await open(userDb);
    expect(await screen.findByText(`Oldingisidan ${isolate('+10%')}`)).toBeTruthy();
  });

  test('a mistakes review is saved as one and compared with nothing', async () => {
    const userDb = await memoryUserDb();
    await previous(userDb, 70);
    finished(FIVE, [0, 0, 0, 0, 0]);
    usePractice.setState({ session: { ...usePractice.getState().session!, review: true } });
    await open(userDb);
    await waitFor(() => expect(usePractice.getState().session?.savedAttemptId).toBe('session-1'));
    expect((await listAttempts(userDb, {}))[0]).toMatchObject({ id: 'session-1', review: true });
    expect(screen.queryByText(/Oldingisidan/)).toBeNull();
  });

  test('no previous attempt: no comparison', async () => {
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    await waitFor(() => expect(usePractice.getState().session?.savedAttemptId).not.toBeNull());
    expect(screen.queryByText(/Oldingisidan/)).toBeNull();
  });

  test('a save failure is reported and the result still shows', async () => {
    const report = jest.spyOn(errors, 'reportError').mockImplementation(() => undefined);
    jest.spyOn(attempts, 'saveAttempt').mockRejectedValueOnce(new Error('disk full'));
    finished(FIVE, [0, 0, 0, 2, null]);
    await open();
    expect(await screen.findByText('Natija saqlanmadi')).toBeTruthy();
    expect(screen.getByText('60%')).toBeTruthy();
    expect(report).toHaveBeenCalledWith(expect.any(Error), 'tests.save');
  });

  test('after a save failure, Retry saves the result', async () => {
    jest.spyOn(errors, 'reportError').mockImplementation(() => undefined);
    jest.spyOn(attempts, 'saveAttempt').mockRejectedValueOnce(new Error('disk full'));
    const userDb = await memoryUserDb();
    finished(FIVE, [0, 0, 0, 2, null]);
    await open(userDb);
    await fireEvent.press(await screen.findByRole('button', { name: 'Qayta urinib köriş' }));
    await waitFor(async () => expect(await listAttempts(userDb, {})).toHaveLength(1));
    expect(screen.queryByText('Natija saqlanmadi')).toBeNull();
  });
});

describe('Wrong answers and the exam review', () => {
  const explained = (id: string, topic: PracticeTopic): PracticeQuestion => ({
    ...asked(id, topic),
    text: [{ text: `Savol ${id}` }],
    options: [
      [{ text: `right ${id}` }],
      [{ text: `wrong ${id}` }],
      [{ text: 'c' }],
      [{ text: 'd' }],
    ],
    explanation: [{ text: `Izoh ${id}` }],
  });

  test('a fiqh result lists its wrong answers with the right one; "show more" reveals the rest', async () => {
    const questions = ['w1', 'w2', 'w3', 'w4', 'ok'].map((id) => ({
      ...explained(id, TAHORAT),
      source: 'fiqh' as const,
    }));
    finished(questions, [1, 1, 1, 1, 0], 'zakat');
    await open();
    expect(await screen.findByText('Xato va ötkazilganlar · 4')).toBeTruthy();
    expect(screen.getByText('Savol w1')).toBeTruthy();
    expect(screen.getByText('wrong w1')).toBeTruthy();
    expect(screen.getByText('right w1')).toBeTruthy();
    expect(screen.getByText('Izoh w1')).toBeTruthy();
    expect(screen.queryByText('Savol w3')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Yana 2 tasini körsatiş' }));
    expect(screen.getByText('Savol w4')).toBeTruthy();
    expect(screen.queryByText('Savol ok')).toBeNull();
    expectEveryPressableLabelled(screen);
  });

  test('skipped questions alone are not called wrong answers (R8)', async () => {
    finished([explained('s1', TAHORAT), explained('ok', TAHORAT)], [null, 0], 'zakat');
    await open();
    expect(await screen.findByText('Xato va ötkazilganlar · 1')).toBeTruthy();
    expect(screen.getByText('Javob berilmagan')).toBeTruthy();
  });

  test('an exam result names the mode, says the time ran out, and offers all answers', async () => {
    finished(FIVE, [0, null, 0, 1, null]);
    const session = usePractice.getState().session!;
    usePractice.setState({
      session: { ...session, mode: 'exam', timeLimitMs: 600_000, timedOut: true },
    });
    await open();
    expect(await screen.findByText('Imtihon')).toBeTruthy();
    expect(screen.getByText('Vaqt tugadi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Barça javoblarni köriş' }));
    expect(screen).toHavePathname('/practice/answers');
  });

  test('a fiqh result starts new questions of the same chapter and topics', async () => {
    const questions = ['w1', 'ok'].map((id) => ({
      ...explained(id, TAHORAT),
      source: 'fiqh' as const,
    }));
    finished(questions, [1, 0], 'zakat');
    const session = usePractice.getState().session!;
    usePractice.setState({ session: { ...session, topicIds: ['deve'] } });
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Yangi savollar bilan' }));
    await waitFor(() => expect(screen).toHavePathname('/practice'));
    expect(usePractice.getState().session).toMatchObject({
      kind: 'fiqh',
      chapter: 'zakat',
      topicIds: ['deve'],
      finishedAt: null,
    });
    expect(usePractice.getState().session?.questions).toHaveLength(2);
  });
});
