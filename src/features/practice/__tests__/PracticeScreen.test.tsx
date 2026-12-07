import { fireEvent, screen, within } from '@testing-library/react-native';

import { isolate } from '@/lib/bidi';
import { usePractice } from '@/stores/practice';
import { practiceSession } from '@/test-utils/practiceSession';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import type { PracticeQuestion } from '../practice';
import { PracticeScreen } from '../PracticeScreen';

const db = fixtureContentDb();
afterAll(() => db.close());
const PASSAGE = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
const COMMENTARY = 'وَهُوَ رُبُعُ الرَّأْسِ';

const quduri = (id: string, over: Partial<PracticeQuestion> = {}): PracticeQuestion => ({
  id,
  source: 'quduri',
  topic: { id: 'quduri-k01', label: 'Tahorat kitobi', icon: null },
  text: [{ text: `Savol ${id}` }],
  options: [
    [{ text: 'Hammasi' }],
    [{ text: 'Uç barmoq' }],
    [{ text: 'Nosiya' }],
    [{ text: 'Bir barmoq' }],
  ],
  answer: 2,
  explanation: null,
  passage: {
    text: PASSAGE,
    link: { chapterId: 'quduri-k01-1', paragraphIds: ['quduri-k01-p0003', 'quduri-k01-p0004'] },
  },
  commentary: { text: COMMENTARY, link: null },
  ...over,
});

const routes = {
  'practice/index': PracticeScreen,
  'practice/result': () => null,
  'reader/[chapterId]': () => null,
  tests: () => null,
};

const start = (questions = [quduri('q1'), quduri('q2')]) =>
  usePractice.getState().startQuduri(questions);
const open = (language: 'uz' | 'ar' = 'uz') =>
  renderRoutes(routes, { db, initialUrl: '/practice', language });
const option = (name: RegExp) => screen.getByRole('button', { name });

beforeEach(() => usePractice.setState({ session: null }));

describe('PracticeScreen', () => {
  test('shows the progress, the topic and the question; Next waits for an answer', async () => {
    start();
    await open();
    expect(await screen.findByText(isolate('1 / 2'))).toBeTruthy();
    expect(screen.getByText('Maşq rejimi')).toBeTruthy();
    expect(screen.getByText('Tahorat kitobi')).toBeTruthy();
    expect(screen.getByText('Savol q1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keyingi' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Xato haqida xabar beriş' })).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('a wrong choice is marked wrong, the right option correct, and the passage appears', async () => {
    start();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^A: Hammasi/ }));
    expect(within(option(/^A: Hammasi/)).getByText('Sizning javobingiz')).toBeTruthy();
    expect(within(option(/^C: Nosiya/)).getByText('Töğri javob')).toBeTruthy();
    expect(within(option(/^B: Uç barmoq/)).queryByText(/javob/)).toBeNull();
    expect(screen.getByText('Notöğri — töğri javob: Nosiya')).toBeTruthy();
    expect(screen.getByText(PASSAGE)).toBeTruthy();
    expect(screen.getByText(COMMENTARY)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keyingi' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Ötkazib yuboriş' })).toBeDisabled();
    expectEveryPressableLabelled(screen);
  });

  test('each option has a test ID by its place, for the end-to-end tests', async () => {
    start();
    await open();
    await screen.findByText(isolate('1 / 2'));
    expect(screen.getByTestId('option-0')).toBeTruthy();
    expect(screen.getByTestId('option-3')).toBeTruthy();
  });

  test('a right choice says so', async () => {
    start();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^C: Nosiya/ }));
    expect(screen.getByText('Töğri!')).toBeTruthy();
    expect(within(option(/^C: Nosiya/)).getByText('Töğri javob')).toBeTruthy();
  });

  test('"Read in book" opens the reader at the passage, with its paragraphs marked', async () => {
    start();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^C: Nosiya/ }));
    await fireEvent.press(screen.getByRole('link', { name: /Kitobda öqiş/ }));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
    expect(screen).toHaveSearchParams({
      chapterId: 'quduri-k01-1',
      paragraph: 'quduri-k01-p0003',
      mark: 'quduri-k01-p0003,quduri-k01-p0004',
    });
  });

  test('an excerpt that is not in the book shows the yellow "!" note instead of the link', async () => {
    start([quduri('q1', { passage: { text: PASSAGE, link: null } })]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^C: Nosiya/ }));
    expect(screen.getAllByText('Bu matn kitobda topilmadi (ustozlar ifodasi)')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /Kitobda öqiş/ })).toBeNull();
  });

  test('Skip counts as skipped, and Next on the last question opens the result', async () => {
    start();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ötkazib yuboriş' }));
    expect(screen.getByText(isolate('2 / 2'))).toBeTruthy();
    await fireEvent.press(option(/^C: Nosiya/));
    await fireEvent.press(screen.getByRole('button', { name: 'Natijani köriş' }));
    expect(screen).toHavePathname('/practice/result');
    expect(usePractice.getState().session).toMatchObject({
      answers: [null, 2],
      finishedAt: expect.any(Number),
    });
  });

  test('closing asks first; ending opens the result', async () => {
    start();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Testni töxtatiş' }));
    expect(screen.getByText('Testni tugatasizmi?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Davom etiş' }));
    expect(usePractice.getState().session?.finishedAt).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Testni töxtatiş' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Tugatiş' }));
    expect(screen).toHavePathname('/practice/result');
  });

  test('a generated fiqh question: chapter name, marked text and the explanation', async () => {
    usePractice.setState({
      session: practiceSession({
        kind: 'fiqh',
        chapter: 'zakat',
        questions: [
          quduri('zakat-1', {
            source: 'fiqh',
            topic: { id: 'deve', label: 'Tuya', icon: '🐪' },
            text: [{ text: 'Bir kişining ' }, { text: '37 tuyasi', bold: true }, { text: ' bor.' }],
            explanation: [{ text: '36–45 tuyaga bitta ' }, { text: 'بنت لبون', arabic: true }],
            passage: null,
            commentary: null,
          }),
        ],
        answers: [null],
        index: 0,
        startedAt: 0,
        finishedAt: null,
      }),
    });
    await open();
    expect(await screen.findByText('Zakot bobi')).toBeTruthy();
    expect(screen.getByText('Bir kişining 37 tuyasi bor.')).toBeTruthy();
    await fireEvent.press(option(/^B: Uç barmoq/));
    expect(screen.getByText('36–45 tuyaga bitta بنت لبون')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Kitobda öqiş/ })).toBeNull();
  });

  test('without a test in progress: an empty state leading to Tests', async () => {
    await open();
    expect(await screen.findByText('Hozir test yöq')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Testlarga' }));
    expect(screen).toHavePathname('/tests');
  });

  test('Arabic option letters', async () => {
    start();
    await open('ar');
    expect(await screen.findByRole('button', { name: /^أ: Hammasi/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^د: Bir barmoq/ })).toBeTruthy();
    // Isolated, so right-to-left text does not turn "1 / 2" into "2 / 1".
    expect(screen.getByText('\u20681 / 2\u2069')).toBeTruthy();
  });
});
