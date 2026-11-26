import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from './AppText';

type PlaceholderScreenProps = {
  title: string;
  children?: ReactNode;
};

/** Temporary screen body used by the Phase 0 tabs until the real screens arrive in Phase 2. */
export function PlaceholderScreen({ title, children }: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1 items-center justify-center bg-bg px-5">
        <AppText weight="semibold" className="text-2xl text-ink">
          {title}
        </AppText>
        {children ? <View className="mt-6 self-stretch">{children}</View> : null}
      </View>
    </SafeAreaView>
  );
}
