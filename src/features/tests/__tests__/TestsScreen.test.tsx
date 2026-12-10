import { fireEvent, screen, within, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import * as queries from '@/content/queries';
import { clearContentQueryCache } from '@/content/useContentQuery';
import { saveAttempt } from '@/db/attempts';
import { useDevPremium } from '@/stores/devPremium';
import { usePractice } from '@/stores/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { TestsScreen } from '../TestsScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  index: () => null,
  tests: TestsScreen,
  paywall: () => null,
  practice: () => null,
  'fiqh/[chapter]/index': () => null,
};
const WIDE = { width: 1194, height: 834 };

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  usePractice.setState({ session: null });
});

describe('Tests: Quduri builder', () => {
  test('Start is disabled until a topic is chosen, then shows the count', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests' });
    const disabled = await screen.findByRole('button', { name: 'Mavzu tanlang' });
    expect(disabled.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole('checkbox', { name: /Tahorat kitobi/ }));
    expect(
      screen.getByRole('button', { name: 'Boşlaş · 1 savol' }).props.accessibilityState,
    ).toMatchObject({ disabled: false });
    expect(screen.getByText('1 ta savol mavjud')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('a locked volume opens the paywall for that volume', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests' });
    await fireEvent.press(await screen.findByRole('button', { name: /2-jild/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'volume:2' });
  });

  test('volume chips are words only (all four are the same book); the chosen volume has a tick', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests' });
    const chip = await screen.findByRole('checkbox', { name: /^1-jild/ });
    for (const n of [1, 2, 3, 4]) expect(screen.queryByTestId(`volume-cover-${n}`)).toBeNull();
    expect(screen.queryByTestId('topics-cover-1')).toBeNull(); // nor the topic list's header
    // Volume 1 starts chosen: a tick; tapping it again takes the tick away.
    expect(within(chip).getByTestId('volume-check')).toBeTruthy();
    await fireEvent.press(chip);
    expect(
      within(screen.getByRole('checkbox', { name: /^1-jild/ })).queryByTestId('volume-check'),
    ).toBeNull();
  });

  test('?topic= preselects the topic', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    expect(
      (await screen.findByRole('checkbox', { name: /Tahorat kitobi/ })).props.accessibilityState,
    ).toMatchObject({ checked: true });
  });

  test("Start begins a practice test of the chosen topics' questions", async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Boşlaş · 1 savol' }));
    await waitFor(() => expect(screen).toHavePathname('/practice'));
    const session = usePractice.getState().session;
    expect(session).toMatchObject({ kind: 'quduri', index: 0, finishedAt: null });
    expect(session?.questions.map((q) => q.id)).toEqual(['qd-0001']);
    expect(session?.questions[0]?.text).toEqual([
      { text: 'Boşga maş tortişda farz miqdor qança?' },
    ]);
  });

  test('a second tap on Start while the test is opening does not open another', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    // The second tap lands while the first is still opening the test (navigation held still here).
    const push = jest.spyOn(router, 'push').mockImplementation(() => undefined);
    const start = await screen.findByRole('button', { name: 'Boşlaş · 1 savol' });
    await fireEvent.press(start);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/practice'));
    await fireEvent.press(start);
    await waitFor(() => expect(usePractice.getState().session).not.toBeNull());
    expect(push.mock.calls.filter(([href]) => href === '/practice')).toHaveLength(1);
  });

  test('exam mode with a 20-minute limit starts an exam', async () => {
    await renderRoutes(routes, { db, layout: WIDE, initialUrl: '/tests?topic=quduri-k01' });
    expect(screen.queryByRole('radiogroup', { name: 'Vaqt çegarasi' })).toBeNull();
    await fireEvent.press(await screen.findByRole('radio', { name: /Imtihon/ }));
    await fireEvent.press(screen.getByRole('radio', { name: '20 daq' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş · 1 savol' }));
    await waitFor(() => expect(screen).toHavePathname('/practice'));
    expect(usePractice.getState().session).toMatchObject({
      mode: 'exam',
      timeLimitMs: 1_200_000,
      topicIds: ['quduri-k01'],
    });
    expectEveryPressableLabelled(screen);
  });

  test('on a phone the mode sheet picks the exam and shows the time limit', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    await fireEvent.press(await screen.findByRole('button', { name: /Maşq/ }));
    await fireEvent.press(screen.getByRole('radio', { name: /Imtihon/ }));
    await fireEvent.press(screen.getByRole('radio', { name: '10 daq' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Boşlaş · 1 savol' }));
    await waitFor(() => expect(screen).toHavePathname('/practice'));
    expect(usePractice.getState().session).toMatchObject({ mode: 'exam', timeLimitMs: 600_000 });
  });

  test('topics show how many are solved; only unsolved with all solved disables Start', async () => {
    const userDb = await memoryUserDb();
    await saveAttempt(
      userDb,
      {
        kind: 'quduri',
        chapter: null,
        mode: 'practice',
        topicIds: ['quduri-k01'],
        total: 1,
        correct: 1,
        wrong: 0,
        skipped: 0,
        percent: 100,
        timeLimitMs: null,
        timedOut: false,
        startedAt: 1,
        finishedAt: 2,
      },
      [{ questionId: 'qd-0001', topicId: 'quduri-k01', source: 'quduri', outcome: 'correct' }],
    );
    await renderRoutes(routes, { db, userDb, initialUrl: '/tests?topic=quduri-k01' });
    // TestBuilder.dc.html: a topic with every question solved says "Completed".
    expect((await screen.findAllByText('Tugallangan')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('checkbox', { name: /, 1 ta$/ }).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Faqat yeçilmaganlar' }));
    // Only unsolved: each topic counts what is left to solve.
    expect(screen.getAllByRole('checkbox', { name: /, 0 ta$/ }).length).toBeGreaterThan(0);
    const start = await screen.findByRole('button', { name: 'Hammasi yeçilgan' });
    expect(start.props.accessibilityState).toMatchObject({ disabled: true });
  });

  test('Start that finds no unsolved question after all says so instead of doing nothing', async () => {
    const userDb = await memoryUserDb();
    // Solved under another topic (a content update moved the question): the count says 1 unsolved.
    await saveAttempt(
      userDb,
      {
        kind: 'quduri',
        chapter: null,
        mode: 'practice',
        topicIds: ['quduri-k02'],
        total: 1,
        correct: 1,
        wrong: 0,
        skipped: 0,
        percent: 100,
        timeLimitMs: null,
        timedOut: false,
        startedAt: 1,
        finishedAt: 2,
      },
      [{ questionId: 'qd-0001', topicId: 'quduri-k02', source: 'quduri', outcome: 'correct' }],
    );
    await renderRoutes(routes, { db, userDb, initialUrl: '/tests?topic=quduri-k01' });
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Faqat yeçilmaganlar' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Boşlaş · 1 savol' }));
    const start = await screen.findByRole('button', { name: 'Hammasi yeçilgan' });
    expect(start.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen).toHavePathname('/tests');
  });

  test('the phone footer keeps room for the summary: the count choices are only as wide as their words', async () => {
    const grows = () =>
      StyleSheet.flatten(screen.getByRole('radio', { name: 'Hammasi' }).props.style)?.flexGrow;
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    expect(await screen.findByText('1 mavzu tanlandi')).toBeTruthy();
    expect(grows()).toBeUndefined();
  });

  test('the phone footer is as tight as the design (TestBuilder.dc.html), so a 390 pt phone shows every word', async () => {
    const style = (role: 'radio' | 'button', name: string | RegExp) =>
      StyleSheet.flatten(screen.getByRole(role, { name }).props.style);
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    expect(await screen.findByText('1 mavzu tanlandi')).toBeTruthy();
    expect(style('radio', 'Hammasi')).toMatchObject({ paddingHorizontal: 8, minHeight: 32 });
    expect(style('button', /^Maşq/)).toMatchObject({ height: 50, paddingHorizontal: 12 });
    expect(style('button', /^Boşlaş/)).toMatchObject({ height: 50 });
  });

  test('a failure loading the questions shows an error with Retry', async () => {
    const list = jest.spyOn(queries, 'listQuestions').mockRejectedValueOnce(new Error('disk'));
    await renderRoutes(routes, { db, initialUrl: '/tests?topic=quduri-k01' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Boşlaş · 1 savol' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Qayta urinib köriş' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Boşlaş · 1 savol' }));
    await waitFor(() => expect(screen).toHavePathname('/practice'));
    expect(list).toHaveBeenCalledTimes(2);
  });

  test("?volume= (a book's Test button) selects the whole volume", async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?volume=1' });
    expect(
      (await screen.findByRole('checkbox', { name: /Tahorat kitobi/ })).props.accessibilityState,
    ).toMatchObject({ checked: true });
    expect(
      screen.getByRole('button', { name: /^Boşlaş · / }).props.accessibilityState,
    ).toMatchObject({ disabled: false });
  });

  test('wide tablets show volumes, topics and settings in three columns', async () => {
    await renderRoutes(routes, { db, layout: WIDE, initialUrl: '/tests' });
    expect(await screen.findByTestId('builder-volumes')).toBeTruthy();
    expect(screen.getByTestId('builder-topics')).toBeTruthy();
    expect(screen.getByTestId('builder-settings')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Arabic labels', async () => {
    await renderRoutes(routes, { db, language: 'ar', initialUrl: '/tests' });
    expect(await screen.findByText('الاختبارات')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: /المجلد 1/ })).toBeTruthy();
  });
});

describe('Tests: fiqh chapters', () => {
  test('three chapters in the design order; Najasat is locked and opens the paywall', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?tab=fiqh' });
    const names = ['Zakot bobi', 'Röza bobi', 'Najosatlar bobi'];
    for (const name of names) expect(await screen.findByText(name)).toBeTruthy();
    expect(screen.getByText('7 mavzu · hisob ustaxonasi bilan')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Najosatlar bobi/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
    expectEveryPressableLabelled(screen);
  });

  test('each chapter shows its best score; one without tests says "not started"', async () => {
    const userDb = await memoryUserDb();
    const fiqh = (correct: number, finishedAt: number) => ({
      kind: 'fiqh' as const,
      chapter: 'zakat' as const,
      mode: 'practice' as const,
      topicIds: ['deve'],
      total: 20,
      correct,
      wrong: 20 - correct,
      skipped: 0,
      percent: Math.round((correct / 20) * 100),
      timeLimitMs: null,
      timedOut: false,
      startedAt: finishedAt - 60_000,
      finishedAt,
    });
    await saveAttempt(userDb, fiqh(17, 2_000_000), []);
    await saveAttempt(userDb, fiqh(12, 3_000_000), []);
    await renderRoutes(routes, { db, userDb, initialUrl: '/tests?tab=fiqh' });
    expect(await screen.findByText('Eng yaxşi natija: 85%')).toBeTruthy();
    expect(screen.getAllByText('Hali boşlanmagan')).toHaveLength(2);
  });

  test('the Arabic chapter badges keep their size with large system text (56 pt boxes)', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests?tab=fiqh' });
    expect(await screen.findByText('Zakot bobi')).toBeTruthy();
    expect(screen.getByText('الزكاة').props.maxFontSizeMultiplier).toBe(1);
  });

  test('a free chapter opens its page; the tab switch changes the URL', async () => {
    await renderRoutes(routes, { db, initialUrl: '/tests' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Fiqh boblari' }));
    expect(screen).toHaveSearchParams({ tab: 'fiqh' });
    await fireEvent.press(await screen.findByRole('button', { name: /Zakot bobi/ }));
    expect(screen).toHavePathname('/fiqh/zakat');
  });
});
