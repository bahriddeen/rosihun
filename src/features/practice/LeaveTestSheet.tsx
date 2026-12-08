import { type NavigationAction, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { usePractice } from '@/stores/practice';

/**
 * Stops Back (the header, Android's button, the iOS swipe) from leaving a test in progress: it asks
 * first. Leaving throws the test away. Finishing is not leaving: a finished test opens its result.
 */
export function useLeaveGuard(active: boolean) {
  const navigation = useNavigation();
  const [pending, setPending] = useState<NavigationAction | null>(null);
  const [leaving, setLeaving] = useState(false);
  usePreventRemove(active && !leaving, ({ data }) => setPending(data.action));
  useEffect(() => {
    if (!leaving || !pending) return;
    const left = usePractice.getState().session?.id;
    navigation.dispatch(pending);
    // Thrown away once the screen is gone (discarding now would redraw the screen sliding out as
    // "no test"), and only the test that was left.
    return () => {
      if (usePractice.getState().session?.id === left) usePractice.getState().discard();
    };
  }, [leaving, pending, navigation]);
  return {
    asking: pending !== null && !leaving,
    stay: () => setPending(null),
    leave: () => setLeaving(true),
  };
}

export function LeaveTestSheet({ guard }: { guard: ReturnType<typeof useLeaveGuard> }) {
  const { t } = useTranslation();
  return (
    <Sheet visible={guard.asking} onClose={guard.stay} title={t('leave.title')}>
      <AppText size={14} className="text-ink2">
        {t('leave.body')}
      </AppText>
      <View className="mt-4 gap-2.5">
        <Button label={t('leave.confirm')} variant="secondary" onPress={guard.leave} block />
        <Button label={t('practice.keepGoing')} onPress={guard.stay} block />
      </View>
    </Sheet>
  );
}
