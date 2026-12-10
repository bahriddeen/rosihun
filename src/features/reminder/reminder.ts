import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { ReminderTime } from '@/stores/settings';

/** Android groups notifications in channels the user can mute one by one; the reminder has its own. */
export const REMINDER_CHANNEL = 'daily-reminder';

/** The times offered: every hour from 05:00 to 23:00. */
export const REMINDER_TIMES: readonly ReminderTime[] = Array.from({ length: 19 }, (_, i) => ({
  hour: i + 5,
  minute: 0,
}));

export const formatTime = ({ hour, minute }: ReminderTime): string =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

/** The notification's words, in the app's language; `channel` is the channel's name in Android settings. */
export type ReminderText = { title: string; body: string; channel: string };

/** The phone's notification calls the reminder uses (tests pass their own). */
export type ReminderDeps = {
  cancelAll: () => Promise<void>;
  setChannel: (id: string, name: string) => Promise<unknown>;
  schedule: (time: ReminderTime, text: ReminderText) => Promise<unknown>;
  getPermission: () => Promise<{ granted: boolean; canAskAgain: boolean }>;
  requestPermission: () => Promise<{ granted: boolean }>;
};

export const phoneNotifications: ReminderDeps = {
  cancelAll: () => cancelAllScheduledNotificationsAsync(),
  setChannel: (id, name) =>
    Platform.OS === 'android'
      ? setNotificationChannelAsync(id, {
          name,
          importance: AndroidImportance.DEFAULT,
        })
      : Promise.resolve(null),
  // 'bestEffort' (the default): within a few minutes of the time, without the exact-alarm permission
  // Google Play restricts.
  schedule: ({ hour, minute }, { title, body }) =>
    scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: REMINDER_CHANNEL,
      },
    }),
  getPermission: () => getPermissionsAsync(),
  requestPermission: () => requestPermissionsAsync(),
};

/**
 * Makes the phone's scheduled notifications match the setting: nothing, or one a day at `time`.
 * The app schedules nothing else, so everything is cancelled first.
 */
export async function syncReminder(
  time: ReminderTime | null,
  text: ReminderText,
  deps: ReminderDeps = phoneNotifications,
): Promise<void> {
  await deps.cancelAll();
  if (!time) return;
  await deps.setChannel(REMINDER_CHANNEL, text.channel);
  await deps.schedule(time, text);
}

/** Asks for notifications only if the phone still lets the app ask. */
export async function askPermission(
  deps: ReminderDeps = phoneNotifications,
): Promise<'granted' | 'denied'> {
  const current = await deps.getPermission();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  return (await deps.requestPermission()).granted ? 'granted' : 'denied';
}

/** Whether the phone will show the app's notifications now (the user can block them at any time). */
export async function notificationsAllowed(
  deps: ReminderDeps = phoneNotifications,
): Promise<boolean> {
  return (await deps.getPermission()).granted;
}
