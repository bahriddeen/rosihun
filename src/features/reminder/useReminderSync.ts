import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useUiLanguage } from '@/components/AppText';
import { reportError } from '@/lib/reportError';
import { useSettings } from '@/stores/settings';

import { syncReminder } from './reminder';

/**
 * Keeps the phone's daily notification in step with the setting: at start-up, when the time changes,
 * and when the language changes (the notification's words are fixed when it is scheduled).
 */
export function useReminderSync(): void {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const reminder = useSettings((state) => state.reminder);
  useEffect(() => {
    syncReminder(reminder, {
      title: t('reminder.title'),
      body: t('reminder.body'),
      channel: t('reminder.channel'),
    }).catch((error: unknown) => reportError(error, 'reminder.sync'));
  }, [reminder, language, t]);
}
