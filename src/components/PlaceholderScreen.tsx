import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type PlaceholderScreenProps = {
  title: string;
  children?: ReactNode;
};

/** Temporary screen body used by the Phase 0 tabs until the real screens arrive in Phase 2. */
export function PlaceholderScreen({ title, children }: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1 items-center justify-center bg-bg px-5">
        <Text className="text-2xl font-semibold text-ink">{title}</Text>
        {children ? <View className="mt-6 self-stretch">{children}</View> : null}
      </View>
    </SafeAreaView>
  );
}
