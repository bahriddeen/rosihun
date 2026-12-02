import { screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { ComponentType } from 'react';

import { ContentDbContext } from '@/content/ContentDbContext';
import { initI18n } from '@/lib/i18n';
import { AppStack, STACK_SCREENS } from '@/navigation/AppStack';
import { useSettings } from '@/stores/settings';
import { fixtureContentDb } from '@/test-utils/fixtureDb';

import TabsLayout from '../../app/(tabs)/_layout';
import HomeRoute from '../../app/(tabs)/index';
import LibraryRoute from '../../app/(tabs)/library';
import ProfileRoute from '../../app/(tabs)/profile';
import ResourcesRoute from '../../app/(tabs)/resources';
import TestsRoute from '../../app/(tabs)/tests';
import PaywallRoute from '../../app/paywall';
import WelcomeRoute from '../../app/welcome';

const db = fixtureContentDb();
afterAll(() => db.close());

// The real route files, under a root layout that skips fonts and the on-device database.
const routes: Record<string, ComponentType> = {
  _layout: () => (
    <ContentDbContext.Provider value={db}>
      <AppStack />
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
};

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
});
