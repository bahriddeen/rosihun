import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChoiceList } from '@/components/ChoiceSheet';
import { Sheet } from '@/components/Sheet';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';
import { type ReminderTime, useSettings } from '@/stores/settings';

import { askPermission, formatTime, notificationsAllowed, REMINDER_TIMES } from './reminder';

const OFF = 'off';

/**
 * Whether the phone shows the app's notifications (null until known). Read again when the app comes
 * back (the user may have changed it in the phone's settings) and when the reminder changes.
 */
export function useNotificationsAllowed(reminder: ReminderTime | null): boolean | null {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    const read = () => {
      notificationsAllowed()
        .then((value) => {
          if (live) setAllowed(value);
        })
        .catch((error: unknown) => reportError(error, 'reminder.permission'));
    };
    read();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => {
      live = false;
      subscription.remove();
    };
  }, [reminder]);
  return allowed;
}

/**
 * The daily reminder: Off or a time. A time asks for notifications first; if the phone refuses, the same
 * sheet says so and offers the phone's settings (one sheet: iOS can't open a second while one closes).
 */
export function ReminderSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const reminder = useSettings((state) => state.reminder);
  const setReminder = useSettings((state) => state.setReminder);
  const [blocked, setBlocked] = useState(false);
  const close = () => {
    setBlocked(false);
    onClose();
  };

  const choose = async (value: string) => {
    const time = REMINDER_TIMES.find((option) => formatTime(option) === value) ?? null;
    if (value === OFF || !time) {
      setReminder(null);
      track('reminder_off', {});
      close();
      return;
    }
    try {
      if ((await askPermission()) === 'granted') {
        setReminder(time);
        track('reminder_set', { hour: time.hour });
        close();
      } else {
        setBlocked(true);
      }
    } catch (error) {
      reportError(error, 'reminder.permission');
      close();
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={blocked ? t('reminder.blockedTitle') : t('profile.reminder')}
    >
      {blocked ? (
        <>
          <AppText size={14} className="text-ink2">
            {t('reminder.blockedBody')}
          </AppText>
          <View className="mt-4 gap-2.5 pb-2">
            <Button
              label={t('reminder.openSettings')}
              onPress={() => {
                close();
                Linking.openSettings().catch((error: unknown) =>
                  reportError(error, 'reminder.settings'),
                );
              }}
              block
            />
            <Button label={t('common.close')} variant="secondary" onPress={close} block />
          </View>
        </>
      ) : (
        <ChoiceList
          label={t('profile.reminder')}
          options={[
            { value: OFF, label: t('reminder.off') },
            ...REMINDER_TIMES.map((time) => ({ value: formatTime(time), label: formatTime(time) })),
          ]}
          value={reminder ? formatTime(reminder) : OFF}
          onChoose={(value) => {
            choose(value).catch((error: unknown) => reportError(error, 'reminder.choose'));
          }}
        />
      )}
    </Sheet>
  );
}
