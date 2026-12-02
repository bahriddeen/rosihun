import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { useDevPremium } from '@/stores/devPremium';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { ResourcesScreen } from '../ResourcesScreen';

const db = fixtureContentDb();
afterAll(() => db.close());

const routes = {
  resources: ResourcesScreen,
  paywall: () => null,
  search: () => null,
  'fiqh/[chapter]/tables': () => null,
};
const open = () => renderRoutes(routes, { db, initialUrl: '/resources' });

beforeEach(() => {
  clearContentQueryCache();
  useDevPremium.setState({ enabled: false });
});

describe('ResourcesScreen', () => {
  test('three flashcard decks and three chapters of tables', async () => {
    await open();
    expect(await screen.findByText('Kartoçka töplamlari')).toBeTruthy();
    expect(screen.getAllByTestId('resources-deck')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /jadvallari/ })).toHaveLength(3);
    expectEveryPressableLabelled(screen);
  });

  test('the card of the day comes from a free deck', async () => {
    await open();
    expect(await screen.findByText('Kun kartoçkasi')).toBeTruthy();
    expect(screen.getByText('zakat: old')).toBeTruthy();
    expect(screen.queryByText('najasat: old')).toBeNull();
  });

  test('Zakat tables open; a Premium chapter opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Zakot bobi jadvallari/ }));
    expect(screen).toHavePathname('/fiqh/zakat/tables');
  });

  test('a Premium chapter opens the paywall', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: /^Najosatlar bobi jadvallari/ }));
    expect(screen).toHavePathname('/paywall');
    expect(screen).toHaveSearchParams({ item: 'fiqh:najasat' });
  });

  test('studying the flashcards is marked "soon"', async () => {
    await open();
    expect(await screen.findByText('Takrorlaş 5-bosqiçda qöşiladi')).toBeTruthy();
  });
});
