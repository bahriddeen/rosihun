import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import type { ComponentType } from 'react';
import * as WindowDimensions from 'react-native/Libraries/Utilities/useWindowDimensions';

import { ContentDbContext } from '@/content/ContentDbContext';
import { UserDbContext } from '@/db/UserDbContext';
import { initI18n } from '@/lib/i18n';
import { AppStack, STACK_SCREENS } from '@/navigation/AppStack';
import { useSettings } from '@/stores/settings';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { memoryUserDb, type TestUserDb } from '@/test-utils/userDb';

import TabsLayout from '../../app/(tabs)/_layout';
import HomeRoute from '../../app/(tabs)/index';
import LibraryRoute from '../../app/(tabs)/library';
import ProfileRoute from '../../app/(tabs)/profile';
import ResourcesRoute from '../../app/(tabs)/resources';
import TestsRoute from '../../app/(tabs)/tests';
import BookRoute from '../../app/book/[bookId]';
import PaywallRoute from '../../app/paywall';
import WelcomeRoute from '../../app/welcome';

const db = fixtureContentDb();
let userDb: TestUserDb;
beforeAll(async () => {
  userDb = await memoryUserDb();
});
afterAll(() => {
  db.close();
  userDb.close();
});

// The real route files, under a root layout that skips fonts and the on-device databases.
const routes: Record<string, ComponentType> = {
  _layout: () => (
    <ContentDbContext.Provider value={db}>
      <UserDbContext.Provider value={userDb}>
        <AppStack />
      </UserDbContext.Provider>
    </ContentDbContext.Provider>
  ),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeRoute,
  '(tabs)/library': LibraryRoute,
  '(tabs)/tests': TestsRoute,
  '(tabs)/resources': ResourcesRoute,
  '(tabs)/profile': ProfileRoute,
  welcome: WelcomeRoute,
  paywall: PaywallRoute,
  'book/[bookId]': BookRoute,
};

type App = Awaited<ReturnType<typeof renderRouter>>;

/** How many copies of the tab shell the app's stack holds (links into a tab must not push a second one). */
function tabShells(app: App): number {
  const stack = app.getRouterState()?.routes[0]?.state; // the app's stack, under Expo Router's __root
  return (stack?.routes ?? []).filter((route) => route.name === '(tabs)').length;
}

beforeAll(() => initI18n('uz'));

describe('navigation', () => {
  test('first run opens Welcome', async () => {
    useSettings.setState({ onboarded: false });
    await renderRouter(routes, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/welcome'));
  });

  test('after Welcome the app opens on Home', async () => {
    useSettings.setState({ onboarded: true, language: 'uz' });
    await renderRouter(routes, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(screen.getByRole('tab', { name: 'Boş sahifa' })).toBeSelected();
  });

  test('every screen stays clear of the camera and rounded corners of a phone on its side', async () => {
    useSettings.setState({ onboarded: true, language: 'uz' });
    await renderRouter(routes, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/'));
    // Safe-area insets are physical (the camera is on the left or the right), whatever the language.
    expect(screen.getByTestId('app-frame').props.edges).toEqual({
      top: 'off',
      bottom: 'off',
      left: 'additive',
      right: 'additive',
    });
  });

  test('Welcome cannot be reopened once done', async () => {
    useSettings.setState({ onboarded: true, language: 'uz' });
    await renderRouter(routes, { initialUrl: '/welcome' });
    await waitFor(() => expect(screen).toHavePathname('/'));
  });

  test('the paywall link opens the paywall, presented as a modal', async () => {
    useSettings.setState({ onboarded: true, language: 'uz' });
    await renderRouter(routes, { initialUrl: '/paywall?item=book:jawhara' });
    await waitFor(() => expect(screen).toHavePathname('/paywall'));
    expect(screen).toHaveSearchParams({ item: 'book:jawhara' });
    expect(STACK_SCREENS.find((s) => s.name === 'paywall')?.options).toMatchObject({
      presentation: 'modal',
    });
  });

  describe('links into a tab from a pushed screen go back to the one tab shell', () => {
    async function openBookPage(lands = '/book/quduri'): Promise<App> {
      useSettings.setState({ onboarded: true, language: 'uz' });
      const app = await renderRouter(routes, { initialUrl: '/' });
      await waitFor(() => expect(screen).toHavePathname('/'));
      await act(() => router.push('/book/quduri'));
      await waitFor(() => expect(screen).toHavePathname(lands));
      return app;
    }

    test("the book page's Test button", async () => {
      const app = await openBookPage();
      await fireEvent.press(await screen.findByRole('button', { name: 'Test' }));
      await waitFor(() => expect(screen).toHavePathname('/tests'));
      expect(screen).toHaveSearchParams({ volume: '1' });
      expect(tabShells(app)).toBe(1);
    });

    test('a book page opened on a wide tablet moves into the Library split view', async () => {
      const size = jest
        .spyOn(WindowDimensions, 'default')
        .mockReturnValue({ width: 1194, height: 834, scale: 2, fontScale: 1 });
      try {
        const app = await openBookPage('/library');
        expect(screen).toHaveSearchParams({ book: 'quduri' });
        expect(tabShells(app)).toBe(1);
      } finally {
        size.mockRestore();
      }
    });

    test("a lesson's question chip", async () => {
      const app = await openBookPage();
      await fireEvent.press(await screen.findByRole('button', { name: /1 savol/ }));
      await waitFor(() => expect(screen).toHavePathname('/tests'));
      expect(tabShells(app)).toBe(1);
    });
  });
});
