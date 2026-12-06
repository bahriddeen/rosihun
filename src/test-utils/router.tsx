import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import type { ComponentType } from 'react';
import { I18nManager } from 'react-native';
import * as WindowDimensions from 'react-native/Libraries/Utilities/useWindowDimensions';

import { i18n, initI18n } from '@/lib/i18n';
import { isRTL } from '@/lib/i18n/languages';

import { Databases, type RenderOptions } from './render';
import { memoryUserDb } from './userDb';

export type RouterRenderOptions = RenderOptions & { initialUrl?: string };

/**
 * Renders route components with Expo Router (so `router.push` and links really navigate), plus the same
 * translations, direction, window size and databases as `renderWithProviders`.
 * Pass only the routes a test needs: `{ index: HomeRoute, 'book/[bookId]': () => null }`.
 * (render.tsx also registers the after-each mock restore.)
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
  const userDb = options.userDb ?? (await memoryUserDb());
  const Layout = () => (
    <Databases db={options.db} userDb={userDb}>
      <Slot />
    </Databases>
  );
  return renderRouter({ _layout: Layout, ...routes }, { initialUrl: options.initialUrl ?? '/' });
}
