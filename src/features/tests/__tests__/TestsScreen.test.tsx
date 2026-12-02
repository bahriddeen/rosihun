import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { useDevPremium } from '@/stores/devPremium';
import { usePractice } from '@/stores/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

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

  test('Exam mode is marked "soon" and cannot be picked', async () => {
    await renderRoutes(routes, { db, layout: WIDE, initialUrl: '/tests' });
    const exam = await screen.findByRole('radio', { name: /Imtihon/ });
    expect(exam.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByRole('radio', { name: /Maşq/ }).props.accessibilityState).toMatchObject({
      selected: true,
    });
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
