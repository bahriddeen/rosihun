import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettings } from '@/stores/settings';

type ScreenOptions = ComponentProps<typeof Stack.Screen>['options'];

/** Every screen outside the tabs. Listed so they are all behind the onboarding guard. */
export const STACK_SCREENS: readonly { name: string; options?: ScreenOptions }[] = [
  { name: '(tabs)' },
  { name: 'book/[bookId]' },
  { name: 'reader/[chapterId]' },
  { name: 'notes' },
  { name: 'practice/index' },
  { name: 'practice/result' },
  { name: 'practice/answers' },
  { name: 'history' },
  { name: 'fiqh/[chapter]/index' },
  { name: 'fiqh/[chapter]/exercises' },
  { name: 'fiqh/[chapter]/tables' },
  { name: 'fiqh/[chapter]/exercise/[kind]' },
  { name: 'flashcards' },
  { name: 'paywall', options: { presentation: 'modal' } },
  { name: 'settings/fonts' },
  { name: 'licences' },
  { name: 'about' },
  { name: 'search' },
  { name: 'dev/states' },
];

/**
 * The app's screens. Until Welcome is finished only Welcome can be opened; afterwards Welcome is gone
 * and everything else is reachable (Expo Router's protected routes redirect accordingly).
 */
export function AppStack() {
  const onboarded = useSettings((state) => state.onboarded);
  return (
    // A phone on its side: every screen stays clear of the camera and the rounded corners. The insets
    // are physical sides, so left / right here (not start / end). Screens pad only top and bottom.
    <SafeAreaView testID="app-frame" edges={['left', 'right']} className="flex-1 bg-bg">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          {STACK_SCREENS.map(({ name, options }) => (
            <Stack.Screen key={name} name={name} options={options} />
          ))}
        </Stack.Protected>
      </Stack>
    </SafeAreaView>
  );
}
