import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import type { ComponentType } from 'react';
import { I18nManager } from 'react-native';
import * as WindowDimensions from 'react-native/Libraries/Utilities/useWindowDimensions';

import { ContentDbContext } from '@/content/ContentDbContext';
import type { ContentDb } from '@/content/queries';
import { i18n, initI18n } from '@/lib/i18n';
import { isRTL } from '@/lib/i18n/languages';

import './render';
import type { RenderOptions } from './render';

export type RouterRenderOptions = RenderOptions & { initialUrl?: string };

/**
 * Renders route components with Expo Router (so `router.push` and links really navigate), plus the same
 * translations, direction, window size and content database as `renderWithProviders`.
 * Pass only the routes a test needs: `{ index: HomeRoute, 'book/[bookId]': () => null }`.
 * (render.tsx, imported for its type, also registers the after-each mock restore.)
 */
export async function renderRoutes(
  routes: Record<string, ComponentType>,
  options: RouterRenderOptions = {},
) {
  const language = options.language ?? 'uz';
  const { width, height } = options.layout ?? { width: 390, height: 844 };
  if (i18n.isInitialized) await i18n.changeLanguage(language);
  else initI18n(language);
  jest.replaceProperty(I18nManager, 'isRTL', isRTL(language));
  jest
    .spyOn(WindowDimensions, 'default')
    .mockReturnValue({ width, height, scale: 2, fontScale: 1 });
  const db: ContentDb | undefined = options.db;
  const Layout = () =>
    db ? (
      <ContentDbContext.Provider value={db}>
        <Slot />
      </ContentDbContext.Provider>
    ) : (
      <Slot />
    );
  return renderRouter({ _layout: Layout, ...routes }, { initialUrl: options.initialUrl ?? '/' });
}
