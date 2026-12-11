import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Sheet } from '@/components/Sheet';
import { StateView } from '@/components/StateView';

import { RESTORE_NOTES } from './PaywallScreen';
import { restorePremium, type RestoreOutcome } from './purchases';

/**
 * Profile → Restore purchase: asks the store at once for a Premium bought earlier on this account
 * (a new phone, a reinstall) and says what it found. Mounted fresh each time it opens.
 */
export function RestoreSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [result, setResult] = useState<RestoreOutcome | 'restoring'>('restoring');
  useEffect(() => {
    void restorePremium().then(setResult);
  }, []);
  const note = result === 'restoring' || result === 'restored' ? null : RESTORE_NOTES[result];

  return (
    <Sheet visible onClose={onClose} title={t('profile.restore')}>
      {result === 'restoring' ? (
        <StateView kind="loading" compact title={t('paywall.restoring')} />
      ) : (
        <View accessibilityLiveRegion="polite" className="pb-2">
          {result === 'restored' ? (
            <AppText weight="semibold" size={17} className="mb-1 text-ink">
              {t('paywall.doneTitle')}
            </AppText>
          ) : null}
          <AppText size={15} leading={1.5} className="text-ink2">
            {note ? t(note) : t('paywall.doneBody')}
          </AppText>
        </View>
      )}
    </Sheet>
  );
}
