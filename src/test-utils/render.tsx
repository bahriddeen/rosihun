import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { I18nManager } from 'react-native';
// React Native's `useWindowDimensions` export reads this module's default on every access, so a spy
// on it reaches every component (a spy on `import * as ReactNative` would only change a copy).
import * as WindowDimensions from 'react-native/Libraries/Utilities/useWindowDimensions';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ContentDbContext } from '@/content/ContentDbContext';
import type { ContentDb } from '@/content/queries';
import { UserDbContext } from '@/db/UserDbContext';
import type { UserDb } from '@/db/userDb';
import { i18n, initI18n } from '@/lib/i18n';
import { isRTL, type Language } from '@/lib/i18n/languages';

import { memoryUserDb } from './userDb';

export type RenderOptions = {
  /** The content database screens read from (see `fixtureContentDb()`); omitted = no provider. */
  db?: ContentDb;
  /** The user database (reading positions, bookmarks…). Default: a fresh, empty one in memory. */
  userDb?: UserDb;
  /** UI language; Arabic also turns the layout right-to-left (I18nManager.isRTL). Default: Uzbek. */
  language?: Language;
  /** Window size seen by `useWindowDimensions`. Default: a phone, 390 × 844. */
  layout?: { width: number; height: number };
  /** The phone's text size (1 = normal, 2 = Android's largest). Default: 1. */
  fontScale?: number;
  /** Safe-area insets. Default: an iPhone held upright (47 top, 34 bottom). */
  insets?: { top: number; left: number; right: number; bottom: number };
};

const PHONE = { width: 390, height: 844 };

// jest.replaceProperty / spyOn below are undone after each test of any file that uses this helper.
afterEach(() => {
  jest.restoreAllMocks();
});

/** The content database (when given) and the user database. */
export function Databases({
  db,
  userDb,
  children,
}: Pick<RenderOptions, 'db' | 'userDb'> & { children: ReactNode }) {
  const withUser = userDb ? (
    <UserDbContext.Provider value={userDb}>{children}</UserDbContext.Provider>
  ) : (
    children
  );
  return db ? (
    <ContentDbContext.Provider value={db}>{withUser}</ContentDbContext.Provider>
  ) : (
    withUser
  );
}

/** Renders a component the way the app does: translated, with safe areas and (optionally) content. */
export async function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const language = options.language ?? 'uz';
  const { width, height } = options.layout ?? PHONE;
  if (i18n.isInitialized) {
    await i18n.changeLanguage(language);
  } else {
    initI18n(language);
  }
  jest.replaceProperty(I18nManager, 'isRTL', isRTL(language));
  jest
    .spyOn(WindowDimensions, 'default')
    .mockReturnValue({ width, height, scale: 2, fontScale: options.fontScale ?? 1 });

  const metrics = {
    frame: { x: 0, y: 0, width, height },
    insets: options.insets ?? { top: 47, left: 0, right: 0, bottom: 34 },
  };
  const userDb = options.userDb ?? (await memoryUserDb());
  // A wrapper (not a parent element) so `rerender` keeps the providers.
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <Databases db={options.db} userDb={userDb}>
        {children}
      </Databases>
    </SafeAreaProvider>
  );
  return render(ui, { wrapper });
}
