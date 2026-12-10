import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Tap } from '@/components/Pressable';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';
import { type Backup, backupSummary, importBackup, parseBackup } from '@/db/backup';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { track } from '@/lib/analytics/analytics';
import { reportError } from '@/lib/reportError';

import { pickBackup, shareBackup } from './backupFile';

type Problem = 'notBackup' | 'tooNew' | 'damaged' | 'failed';
type Step =
  | { kind: 'menu' }
  | { kind: 'summary'; backup: Backup }
  | { kind: 'confirmReplace'; backup: Backup }
  | { kind: 'restoring' }
  | { kind: 'done' }
  | { kind: 'problem'; problem: Problem };

/** A choice with a line saying what it does (Merge / Replace). */
function Option({ title, hint, onPress }: { title: string; hint: string; onPress: () => void }) {
  return (
    <Tap
      label={`${title}, ${hint}`}
      onPress={onPress}
      className="rounded-xl border border-line-strong bg-surface px-4 py-3"
      style={{ minHeight: 56 }}
    >
      <AppText weight="semibold" size={16} className="text-ink">
        {title}
      </AppText>
      <AppText size={13} className="mt-0.5 text-ink2">
        {hint}
      </AppText>
    </Tap>
  );
}

/**
 * Profile → Backup (file): save everything to a file through the share sheet, or restore one (Merge or
 * Replace, which asks again). Every step stays in this one sheet: iOS can't open a second while one closes.
 */
export function BackupSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const db = useUserDb();
  const [step, setStep] = useState<Step>({ kind: 'menu' });
  // The share sheet, the picker and the restore each run once, however fast the taps.
  const busy = useRef(false);
  const once = (task: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    task().finally(() => {
      busy.current = false;
    });
  };
  const close = () => {
    // A restore takes about a second; closing then would hide whether it worked.
    if (step.kind === 'restoring') return;
    setStep({ kind: 'menu' });
    onClose();
  };

  const save = () =>
    once(async () => {
      try {
        await shareBackup(db, t('backup.shareTitle'));
        track('backup_shared', {});
      } catch (error) {
        reportError(error, 'backup.save');
        setStep({ kind: 'problem', problem: 'failed' });
      }
    });

  const pick = () =>
    once(async () => {
      try {
        const picked = await pickBackup();
        if (picked.kind === 'cancelled') return;
        if (picked.kind === 'notBackup') {
          setStep({ kind: 'problem', problem: 'notBackup' });
          return;
        }
        const parsed = parseBackup(picked.text);
        setStep(
          parsed.ok
            ? { kind: 'summary', backup: parsed.backup }
            : { kind: 'problem', problem: parsed.reason },
        );
      } catch (error) {
        reportError(error, 'backup.pick');
        setStep({ kind: 'problem', problem: 'failed' });
      }
    });

  const restore = (backup: Backup, mode: 'merge' | 'replace') =>
    once(async () => {
      setStep({ kind: 'restoring' });
      try {
        await importBackup(db, backup, mode);
      } catch (error) {
        reportError(error, 'backup.restore');
        setStep({ kind: 'problem', problem: 'failed' });
        return;
      }
      setStep({ kind: 'done' });
      // The restore worked: a failing announcement must not tell the user otherwise.
      try {
        notifyUserDataChanged();
      } catch (error) {
        reportError(error, 'backup.announce');
      }
      track('backup_restored', { mode });
    });

  const title = {
    menu: t('profile.backup'),
    summary: t('backup.restore'),
    confirmReplace: t('backup.replaceTitle'),
    restoring: t('backup.restore'),
    done: t('backup.done'),
    problem: step.kind === 'problem' ? t(`backup.${step.problem}`) : '',
  }[step.kind];

  return (
    <Sheet visible={visible} onClose={close} title={title}>
      <View className="gap-2.5 pb-2">
        {step.kind === 'menu' ? (
          <>
            <AppText size={14} className="mb-1.5 text-ink2">
              {t('backup.intro')}
            </AppText>
            <Button label={t('backup.save')} icon="download" onPress={save} block />
            <Button
              label={t('backup.restore')}
              icon="refresh"
              variant="secondary"
              onPress={pick}
              block
            />
          </>
        ) : null}

        {step.kind === 'summary' ? (
          <>
            <AppText weight="semibold" size={14} className="text-ink">
              {t('backup.fileHolds')}
            </AppText>
            <View className="mb-1.5 gap-1">
              {Object.entries(backupSummary(step.backup)).map(([key, count]) => (
                <AppText key={key} size={14} className="text-ink2">
                  {t(`backup.${key as keyof ReturnType<typeof backupSummary>}`, { count })}
                </AppText>
              ))}
            </View>
            <Option
              title={t('backup.merge')}
              hint={t('backup.mergeHint')}
              onPress={() => restore(step.backup, 'merge')}
            />
            <Option
              title={t('backup.replace')}
              hint={t('backup.replaceHint')}
              onPress={() => setStep({ kind: 'confirmReplace', backup: step.backup })}
            />
            <Button label={t('common.cancel')} variant="ghost" onPress={close} block />
          </>
        ) : null}

        {step.kind === 'confirmReplace' ? (
          <>
            <AppText size={14} className="mb-1.5 text-ink2">
              {t('backup.replaceBody')}
            </AppText>
            <Button
              label={t('backup.replaceConfirm')}
              onPress={() => restore(step.backup, 'replace')}
              block
            />
            <Button label={t('common.cancel')} variant="secondary" onPress={close} block />
          </>
        ) : null}

        {step.kind === 'restoring' ? (
          <StateView kind="loading" title={t('backup.restoring')} compact />
        ) : null}

        {step.kind === 'problem' ? (
          <AppText size={14} className="mb-1.5 text-ink2">
            {t(`backup.${step.problem}Body`)}
          </AppText>
        ) : null}
        {step.kind === 'problem' || step.kind === 'done' ? (
          <Button label={t('common.close')} variant="secondary" onPress={close} block />
        ) : null}
      </View>
    </Sheet>
  );
}
