import { existsSync } from 'node:fs';
import path from 'node:path';

import { fireEvent, screen } from '@testing-library/react-native';

import type { ContentDb } from '@/content/queries';
import { clearContentQueryCache } from '@/content/useContentQuery';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { openNodeContentDb } from '../../../../scripts/content/db/nodeContentDb';
import { TablesScreen } from '../TablesScreen';

const fixture = fixtureContentDb();
afterAll(() => fixture.close());

const routes = {
  paywall: () => null,
  'fiqh/[chapter]/index': () => null,
  'fiqh/[chapter]/tables': TablesScreen,
};
const open = (url: string, options: { db?: ContentDb; language?: 'uz' | 'ar' } = {}) =>
  renderRoutes(routes, { db: options.db ?? fixture, language: options.language, initialUrl: url });

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

describe('TablesScreen', () => {
  test("the Zakat camel table's first header cell, in Uzbek", async () => {
    await open('/fiqh/zakat/tables');
    expect(await screen.findByText('Soni')).toBeTruthy();
    expect(screen.getByText('Tuya')).toBeTruthy();
    expect(screen.getByText('1 qöy')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('…and in Arabic', async () => {
    await open('/fiqh/zakat/tables', { language: 'ar' });
    expect(await screen.findByText('العدد')).toBeTruthy();
    expect(screen.getByText('شاة')).toBeTruthy();
  });

  test('Najasat without Premium: locked', async () => {
    await open('/fiqh/najasat/tables');
    expect(await screen.findByText('Premium bilan oçiladi')).toBeTruthy();
    expect(screen.queryByText('Soni')).toBeNull();
  });
});

const REAL_DB = path.join(__dirname, '../../../../content/content.db');
const describeReal = existsSync(REAL_DB) ? describe : describe.skip;

describeReal('TablesScreen with the real content', () => {
  let real: ContentDb & { close: () => void };
  beforeAll(() => {
    real = openNodeContentDb(REAL_DB);
  });
  afterAll(() => real.close());

  test('one chip per Zakat table; a chip shows its table, with its notes', async () => {
    await open('/fiqh/zakat/tables', { db: real });
    expect(await screen.findByRole('radio', { name: 'Tuya' })).toBeTruthy();
    expect(screen.getByText('5–9')).toBeTruthy();
    expect(screen.getByText(/200 dan keyin farz/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Qöy' }));
    expect(screen.getByText('40–120')).toBeTruthy();
    expect(screen.queryByText('5–9')).toBeNull();
  });

  test('Najasat (Premium preview): one wide table, no chips', async () => {
    useDevPremium.setState({ enabled: true });
    await open('/fiqh/najasat/tables', { db: real });
    expect(await screen.findByText('Abu Hanifa')).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });
});
