import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AppState, type AppStateStatus, StyleSheet } from 'react-native';

import { isolate } from '@/lib/bidi';
import { usePractice } from '@/stores/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { colorsFor } from '@/theme/tokens';

import type { PracticeQuestion } from '../practice';
import { PracticeScreen } from '../PracticeScreen';

const db = fixtureContentDb();
afterAll(() => db.close());
const asked = (n: number): PracticeQuestion => ({
  id: `q${n}`,
  source: 'quduri',
  topic: { id: 'quduri-k01', label: 'Tahorat kitobi', icon: null },
  text: [{ text: `Savol ${n}` }],
  options: [[{ text: 'Alif' }], [{ text: 'Be' }], [{ text: 'Te' }], [{ text: 'Se' }]],
  answer: 2,
  explanation: null,
  passage: null,
  commentary: null,
});
const twenty = Array.from({ length: 20 }, (_, i) => asked(i + 1));

const routes = {
  'practice/index': PracticeScreen,
  'practice/result': () => null,
  tests: () => null,
};
const WIDE = { width: 1194, height: 834 };

const startExam = (timeLimitMs: number | null = null, startedAgo = 0) => {
  usePractice
    .getState()
    .startQuduri(twenty, { mode: 'exam', topicIds: ['quduri-k01'], timeLimitMs });
  const session = usePractice.getState().session;
  if (session && startedAgo)
    usePractice.setState({ session: { ...session, startedAt: Date.now() - startedAgo } });
};
const open = (options: { language?: 'uz' | 'ar'; layout?: typeof WIDE } = {}) =>
  renderRoutes(routes, { db, initialUrl: '/practice', ...options });
const option = (name: RegExp) => screen.getByRole('button', { name });
const mapItem = (n: number) => screen.getByTestId(`map-${n}`);

beforeEach(() => usePractice.setState({ session: null }));

describe('ExamScreen', () => {
  test('wide: the map is beside the question with 20 numbers; answers show no right or wrong', async () => {
    startExam();
    await open({ layout: WIDE });
    expect(await screen.findByText('Savol 1')).toBeTruthy();
    expect(screen.getByText('1-savol')).toBeTruthy();
    for (let n = 1; n <= 20; n++) expect(mapItem(n)).toBeTruthy();
    expect(screen.getByText('Imtihon rejimida töğri javob test oxirida körsatiladi.')).toBeTruthy();
    await fireEvent.press(option(/^A: Alif/));
    expect(screen.queryByText('Töğri javob')).toBeNull();
    expect(screen.queryByText('Sizning javobingiz')).toBeNull();
    expect(option(/^A: Alif/).props.accessibilityState).toMatchObject({ selected: true });
    // An exam answer can be changed.
    await fireEvent.press(option(/^B: Be/));
    expect(usePractice.getState().session?.answers[0]).toBe(1);
    expect(screen.getByText(`${isolate('1 / 20')} javob berildi`)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xato haqida xabar beriş' })).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('answering marks the numbers; a flag marks one; tapping a number opens it', async () => {
    startExam();
    await open({ layout: WIDE });
    for (let n = 1; n <= 3; n++) {
      await fireEvent.press(await screen.findByRole('button', { name: /^C: Te/ }));
      await fireEvent.press(screen.getByRole('button', { name: 'Keyingi' }));
    }
    expect(mapItem(1).props.accessibilityLabel).toBe('1-savol, Javob berilgan');
    expect(mapItem(4).props.accessibilityLabel).toBe('4-savol, Joriy savol');
    // Tab-Question.dc.html: the current number is solid green, answered ones pale green.
    const fill = (n: number) => StyleSheet.flatten(mapItem(n).props.style).backgroundColor;
    expect(fill(4)).toBe(colorsFor('light').primary);
    expect(fill(1)).toBe(colorsFor('light').primaryTint);
    expect(fill(5)).toBe(colorsFor('light').surface);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Keyinroq qaytiş' }));
    expect(mapItem(4).props.accessibilityLabel).toBe(
      '4-savol, Joriy savol, Keyinroq qaytiş uçun belgilangan',
    );
    await fireEvent.press(mapItem(12));
    expect(screen.getByText('Savol 12')).toBeTruthy();
    expect(screen.getByText('12-savol')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Oldingi' }));
    expect(screen.getByText('Savol 11')).toBeTruthy();
  });

  test('each option has a test ID by its place, for the end-to-end tests', async () => {
    startExam();
    await open();
    await screen.findByText('Savol 1');
    expect(screen.getByTestId('option-0')).toBeTruthy();
    expect(screen.getByTestId('option-3')).toBeTruthy();
  });

  test('phone: Finish keeps the page margin at the end of the header (Tab-Question.dc.html)', async () => {
    startExam(600_000);
    await open();
    await screen.findByText('Savol 1');
    // The close icon brings its own room at the start; Finish is a word and needs the 20 pt.
    expect(StyleSheet.flatten(screen.getByTestId('exam-header').props.style)).toMatchObject({
      paddingStart: 8,
      paddingEnd: 20,
    });
  });

  test('phone: "Questions" opens the map in a sheet', async () => {
    startExam();
    await open();
    expect(await screen.findByText('Savol 1')).toBeTruthy();
    expect(screen.queryByTestId('map-5')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /Savollar/ }));
    await fireEvent.press(mapItem(5));
    expect(screen.getByText('Savol 5')).toBeTruthy();
  });

  test('Finish with unanswered questions asks first, then opens the result', async () => {
    startExam();
    await open({ layout: WIDE });
    for (let n = 1; n <= 3; n++) {
      await fireEvent.press(await screen.findByRole('button', { name: /^C: Te/ }));
      await fireEvent.press(screen.getByRole('button', { name: 'Keyingi' }));
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Yakunlaş' }));
    expect(screen.getByText('17 ta savolga javob berilmagan.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Davom etiş' }));
    expect(usePractice.getState().session?.finishedAt).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Yakunlaş' }));
    const sheet = screen.getByTestId('finish-sheet');
    await fireEvent.press(within(sheet).getByRole('button', { name: 'Yakunlaş' }));
    await waitFor(() => expect(screen).toHavePathname('/practice/result'));
  });

  test('the clock counts down the time left; under a minute it is marked', async () => {
    startExam(600_000, 599_500);
    await open({ layout: WIDE });
    expect(await screen.findByText(isolate('0:01'))).toBeTruthy();
    expect(screen.getByLabelText('Qolgan vaqt: 1 daqiqadan kam')).toBeTruthy();
  });

  test('without a limit the clock counts the time spent', async () => {
    startExam(null, 65_000);
    await open({ layout: WIDE });
    expect(await screen.findByText(isolate('1:05'))).toBeTruthy();
  });

  test('time already over when the screen opens → the result, marked timed out', async () => {
    startExam(600_000, 700_000);
    await open({ layout: WIDE });
    await waitFor(() => expect(screen).toHavePathname('/practice/result'));
    expect(usePractice.getState().session?.timedOut).toBe(true);
  });

  test('coming back to the app after the time ran out → the result', async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
    startExam(600_000);
    await open({ layout: WIDE });
    expect(await screen.findByText('Savol 1')).toBeTruthy();
    const later = Date.now() + 700_000;
    jest.spyOn(Date, 'now').mockReturnValue(later);
    await act(async () => listeners.forEach((listener) => listener('active')));
    await waitFor(() => expect(screen).toHavePathname('/practice/result'));
    expect(usePractice.getState().session?.timedOut).toBe(true);
  });

  test('Arabic: the map and counter read right to left', async () => {
    startExam();
    await open({ language: 'ar', layout: WIDE });
    expect(await screen.findByText(`أُجيب عن ${isolate('0 / 20')}`)).toBeTruthy();
    expect(mapItem(1)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'التالي' })).toBeTruthy();
  });
});

describe('Leaving a test', () => {
  const openFromTests = async (mode: 'practice' | 'exam') => {
    await renderRoutes(routes, { db, initialUrl: '/tests' });
    if (mode === 'exam') startExam();
    else usePractice.getState().startQuduri(twenty);
    await act(async () => router.push('/practice'));
    expect(await screen.findByText('Savol 1')).toBeTruthy();
  };

  test.each(['practice', 'exam'] as const)('Back asks before leaving (%s)', async (mode) => {
    await openFromTests(mode);
    await act(async () => router.back());
    expect(await screen.findByText('Testdan çiqasizmi?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Davom etiş' }));
    expect(screen).toHavePathname('/practice');
    await act(async () => router.back());
    await fireEvent.press(await screen.findByRole('button', { name: 'Çiqiş' }));
    await waitFor(() => expect(screen).toHavePathname('/tests'));
    expect(usePractice.getState().session).toBeNull();
  });

  test('the test is thrown away only once its screen is gone (no "no test" flash)', async () => {
    await openFromTests('practice');
    let questionShownWhenDiscarded: boolean | null = null;
    const unsubscribe = usePractice.subscribe((state) => {
      if (state.session === null && questionShownWhenDiscarded === null)
        questionShownWhenDiscarded = screen.queryByText('Savol 1') !== null;
    });
    try {
      await act(async () => router.back());
      await fireEvent.press(await screen.findByRole('button', { name: 'Çiqiş' }));
      await waitFor(() => expect(usePractice.getState().session).toBeNull());
      expect(questionShownWhenDiscarded).toBe(false);
      expect(screen.queryByText('Hozir test yöq')).toBeNull();
    } finally {
      unsubscribe();
    }
  });
});
