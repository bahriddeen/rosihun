import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { exerciseResults } from '@/db/stats';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { ExercisesScreen } from '../../ExercisesScreen';
import { hintFor, workshopProblem } from '../../questions';
import { plainText } from '../../richText';
import { createRng } from '../../rng';
import { ExerciseScreen } from '../ExerciseScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  paywall: () => null,
  'fiqh/[chapter]/index': () => null,
  'fiqh/[chapter]/exercises': ExercisesScreen,
  'fiqh/[chapter]/tables': () => null,
  'fiqh/[chapter]/exercise/[kind]': ExerciseScreen,
};
// Math.random is held still, so the screen's problems are the ones this seed gives.
const SEED = Math.floor(0.25 * 2 ** 32);
const problems = () => {
  const rng = createRng(SEED);
  return (category: string, chapter: 'zakat' | 'fasting' = 'zakat') =>
    workshopProblem(chapter, category, 'uz', rng);
};
const NAMES: Record<string, string> = {
  CZ: 'Jaza’a',
  HK: 'Hiqqa',
  BL: 'Bint labun',
  BM: 'Bint maxoz',
  SH: 'Qöy',
  TB: 'Tabi’',
  MS: 'Musinna',
};
const plus = (key: string) =>
  screen.getByRole('button', { name: `${NAMES[key]}: bittaga köpaytiriş` });
const minus = (key: string) =>
  screen.getByRole('button', { name: `${NAMES[key]}: bittaga kamaytiriş` });

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
  jest.spyOn(Math, 'random').mockReturnValue(0.25);
});

describe('Calculation workshop (Q7)', () => {
  test('a camel problem with a − / + counter per animal; − stops at nought', async () => {
    const next = problems();
    const { question } = next('deve');
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    expect(await screen.findByText('Hisob ustaxonasi')).toBeTruthy();
    expect(screen.getByText('Zakot bobi · Maşqlar')).toBeTruthy();
    expect(screen.getByText(plainText(question.text))).toBeTruthy();
    for (const name of Object.values(NAMES).filter((n) => !['Tabi’', 'Musinna'].includes(n)))
      expect(screen.getByText(name)).toBeTruthy();
    await fireEvent.press(plus('BM'));
    await fireEvent.press(plus('BM'));
    expect(screen.getByLabelText('Bint maxoz: 2')).toBeTruthy();
    await fireEvent.press(minus('BM'));
    await fireEvent.press(minus('BM'));
    await fireEvent.press(minus('BM'));
    expect(screen.getByLabelText('Bint maxoz: 0')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('the right animals → "Right!" with the explanation and one solved; wrong → try again', async () => {
    const next = problems();
    const { question, work } = next('deve');
    if (work.type !== 'herd') throw new Error('camels are counted');
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    await screen.findByText(plainText(question.text));
    // Something wrong first: one sheep more than the answer.
    await fireEvent.press(plus('SH'));
    for (const [key, n] of Object.entries(work.solutions[0]!))
      for (let i = 0; i < n; i++) await fireEvent.press(plus(key));
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    expect(screen.getByText('Hali töğri emas, yana urinib köring.')).toBeTruthy();
    await fireEvent.press(minus('SH'));
    if ((work.solutions[0]!.SH ?? 0) > 0) await fireEvent.press(plus('SH'));
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    expect(screen.getByText('Töğri!')).toBeTruthy();
    expect(screen.getByText(plainText(question.explanation))).toBeTruthy();
    expect(screen.getByText('Yeçilgan masalalar: 1')).toBeTruthy();
  });

  test('a solved problem counts once, even when touched and checked again', async () => {
    const next = problems();
    const { question, work } = next('deve');
    if (work.type !== 'herd') throw new Error('camels are counted');
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    await screen.findByText(plainText(question.text));
    for (const [key, n] of Object.entries(work.solutions[0]!))
      for (let i = 0; i < n; i++) await fireEvent.press(plus(key));
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    expect(screen.getByText('Yeçilgan masalalar: 1')).toBeTruthy();
    for (let round = 0; round < 3; round++) {
      await fireEvent.press(plus('SH'));
      await fireEvent.press(minus('SH'));
      await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    }
    expect(screen.getByText('Yeçilgan masalalar: 1')).toBeTruthy();
  });

  test('Hint shows the category’s hint; Show solution fills the answer but solves nothing', async () => {
    const next = problems();
    const { question, work } = next('deve');
    if (work.type !== 'herd') throw new Error('camels are counted');
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    await screen.findByText(plainText(question.text));
    await fireEvent.press(screen.getByRole('button', { name: 'Maslahat' }));
    expect(screen.getByText(hintFor('zakat', 'deve', 'uz'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Yeçimni körsatiş' }));
    expect(screen.getByText('Yeçim')).toBeTruthy();
    expect(screen.getByText(plainText(question.explanation))).toBeTruthy();
    for (const [key, n] of Object.entries(work.solutions[0]!))
      expect(screen.getByLabelText(`${NAMES[key]}: ${n}`)).toBeTruthy();
    expect(screen.getByText('Yeçilgan masalalar: 0')).toBeTruthy();
  });

  test('a money problem takes a number with comma decimals; New problem asks another', async () => {
    const next = problems();
    next('deve');
    const { question, work } = next('nakit');
    if (work.type !== 'num') throw new Error('money is a number');
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    await fireEvent.press(await screen.findByRole('radio', { name: /Pul \/ Oltin/ }));
    expect(screen.getByText(plainText(question.text))).toBeTruthy();
    const field = screen.getByLabelText(`Javob, ${work.unit}`);
    await fireEvent.changeText(field, String(work.value).replace('.', ','));
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    expect(screen.getByText('Töğri!')).toBeTruthy();
    const { question: another } = next('nakit');
    await fireEvent.press(screen.getByRole('button', { name: 'Yangi masala' }));
    expect(screen.getByText(plainText(another.text))).toBeTruthy();
    expect(screen.queryByText('Töğri!')).toBeNull();
    expect(screen.getByLabelText(`Javob, ${work.unit}`).props.value).toBe('');
  });

  test('the keyboard never covers the answer: the page moves it up, and scrolling closes the keyboard', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    const page = await screen.findByTestId('workshop-page');
    // iOS's number keypad has no Done key: dragging the page puts the keyboard away.
    expect(page.props).toMatchObject({
      automaticallyAdjustKeyboardInsets: true,
      keyboardDismissMode: 'on-drag',
    });
  });

  test('"No zakat" is a switch beside the number', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/workshop' });
    await fireEvent.press(await screen.findByRole('radio', { name: /Ekin/ }));
    const none = screen.getByRole('checkbox', { name: 'Zakot lozim emas' });
    await fireEvent.press(none);
    expect(
      screen.getByRole('checkbox', { name: 'Zakot lozim emas' }).props.accessibilityState,
    ).toMatchObject({ checked: true });
  });

  test('Fasting has the workshop too, with "No qaza"', async () => {
    useDevPremium.setState({ enabled: true });
    await renderRoutes(routes, { db, initialUrl: '/fiqh/fasting/exercise/workshop' });
    expect(await screen.findByRole('checkbox', { name: 'Qazo lozim emas' })).toBeTruthy();
  });

  test('leaving saves the problems solved; the exercise tile shows it', async () => {
    const userDb = await memoryUserDb();
    const next = problems();
    const { work } = next('deve');
    if (work.type !== 'herd') throw new Error('camels are counted');
    await renderRoutes(routes, { db, userDb, initialUrl: '/fiqh/zakat/exercises' });
    await fireEvent.press(await screen.findByRole('button', { name: /Hisob ustaxonasi/ }));
    await screen.findByRole('button', { name: 'Tekşiriş' });
    for (const [key, n] of Object.entries(work.solutions[0]!))
      for (let i = 0; i < n; i++) await fireEvent.press(plus(key));
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    // A second Check on the same problem counts once.
    await fireEvent.press(screen.getByRole('button', { name: 'Tekşiriş' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Orqaga' }));
    await waitFor(() => expect(screen).toHavePathname('/fiqh/zakat/exercises'));
    expect(await screen.findByText('Eng yaxşi natija: 1')).toBeTruthy();
    expect((await exerciseResults(userDb, 'zakat')).get('workshop')).toEqual({ best: 1, last: 1 });
  });

  test('nothing tried: nothing saved', async () => {
    const userDb = await memoryUserDb();
    await renderRoutes(routes, { db, userDb, initialUrl: '/fiqh/zakat/exercises' });
    await fireEvent.press(await screen.findByRole('button', { name: /Hisob ustaxonasi/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Orqaga' }));
    await waitFor(() => expect(screen).toHavePathname('/fiqh/zakat/exercises'));
    expect((await exerciseResults(userDb, 'zakat')).size).toBe(0);
  });
});

describe('ExerciseScreen frame', () => {
  test('a locked chapter’s exercise leads to the paywall', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/najasat/exercise/rulings' });
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Premium’ni köriş' }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
  });

  test('an exercise the chapter does not have: an error, not a crash', async () => {
    await renderRoutes(routes, { db, initialUrl: '/fiqh/zakat/exercise/rulings' });
    expect(await screen.findByText('Maşq topilmadi')).toBeTruthy();
  });

  test('Arabic: the workshop in Arabic', async () => {
    await renderRoutes(routes, { db, language: 'ar', initialUrl: '/fiqh/zakat/exercise/workshop' });
    expect(await screen.findByRole('button', { name: 'تحقّق' })).toBeTruthy();
    expect(screen.getByText('ورشة الحساب')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'تلميح' })).toBeTruthy();
  });
});
