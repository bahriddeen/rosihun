import { fireEvent, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';
import { latinReadingFamily } from '@/theme/fonts';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { AboutScreen } from '../AboutScreen';

jest.mock('expo-linking', () => ({
  ...jest.requireActual<object>('expo-linking'),
  openURL: jest.fn(() => Promise.resolve(true)),
}));

const db = fixtureContentDb();
afterAll(() => db.close());

beforeEach(() => {
  clearContentQueryCache();
  jest.mocked(Linking.openURL).mockClear();
});

describe('AboutScreen', () => {
  test.each([
    ['uz', 'Biz kimmiz?'],
    ['tr', 'Biz Kimiz?'],
    ['ar', 'من نحن؟'],
  ] as const)('%s: the page title from the content', async (language, title) => {
    await renderRoutes({ about: AboutScreen }, { db, language, initialUrl: '/about' });
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getAllByLabelText(/Rosihun/).length).toBeGreaterThan(0);
    expectEveryPressableLabelled(screen);
  });

  test("the logo card's text doesn't grow with the phone's text size (it must fit a phone's width)", async () => {
    await renderRoutes({ about: AboutScreen }, { db, initialUrl: '/about' });
    const madrasa = await screen.findByText('IRŞOD MADRASASI', { includeHiddenElements: true });
    expect(madrasa.props.maxFontSizeMultiplier).toBe(1);
  });

  test('body paragraphs are set in the reading font (Noto Serif by default), as in the design', async () => {
    await renderRoutes({ about: AboutScreen }, { db, initialUrl: '/about' });
    expect(await screen.findByText('Matn.')).toHaveStyle({
      fontFamily: latinReadingFamily('notoSerif', 'regular'),
    });
  });
});

const REAL_DB = join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('AboutScreen with the real page', () => {
  const real = existsSync(REAL_DB) ? openNodeContentDb(REAL_DB) : null;
  afterAll(() => real?.close());

  test('Bismillah, contacts, "report an error" and the closing verse', async () => {
    if (real === null) throw new Error('no content.db');
    await renderRoutes({ about: AboutScreen }, { db: real, initialUrl: '/about' });
    // Matched by its start: the content writes shadda before fatha.
    expect(await screen.findByText(/^بِسْمِ/)).toBeTruthy();
    expect(screen.getByText(/^وَقُلِ اعْمَلُوا/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: 'E-poçta, rosihun.app@gmail.com' }));
    expect(Linking.openURL).toHaveBeenCalledWith('mailto:rosihun.app@gmail.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Xato haqida xabar beriş' }));
    expect(Linking.openURL).toHaveBeenLastCalledWith(
      `mailto:rosihun.app@gmail.com?subject=${encodeURIComponent('Rosihun: xato haqida')}`,
    );
    expectEveryPressableLabelled(screen);
  });
});
