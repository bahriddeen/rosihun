import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { ListRow, type ListRowProps } from '@/components/ListRow';
import { MadrasaMark } from '@/components/MadrasaMark';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { Toggle } from '@/components/Toggle';
import {
  instagramUrl,
  mailtoUrl,
  openLink,
  PRIVACY_POLICY_URL,
  useAbout,
} from '@/features/about/useAbout';
import { WeeklyGoalCard } from '@/features/home/WeeklyGoalCard';
import { CONTENT_DB_VERSION } from '@/content/ContentProvider';
import { clearUserData } from '@/db/backup';
import { notifyUserDataChanged, useUserDb } from '@/db/userQuery';
import { BackupSheet } from '@/features/backup/BackupSheet';
import { RestoreSheet } from '@/features/premium/RestoreSheet';
import { reportError } from '@/lib/reportError';
import { usePremium } from '@/features/premium/usePremium';
import { formatTime } from '@/features/reminder/reminder';
import { ReminderSheet, useNotificationsAllowed } from '@/features/reminder/ReminderSheet';
import { isProductionBuild } from '@/lib/sentry';
import { useDevPremium } from '@/stores/devPremium';
import { useSettings } from '@/stores/settings';

import { LanguageSheet } from './LanguageSheet';
import { THEME_LABEL_KEYS, ThemeSheet } from './ThemeSheet';

/** The design's icon colours (Profile.dc.html): green, blue-grey, gold and red squares. */
const TONES = {
  green: { bg: 'bg-primary-tint', fg: 'primary' },
  grey: { bg: 'bg-neutral-bg', fg: 'neutralInk' },
  gold: { bg: 'bg-surface2', fg: 'accentInk' },
  red: { bg: 'bg-wrong-bg', fg: 'wrongInk' },
} as const satisfies Record<string, NonNullable<ListRowProps['iconTone']>>;

/** A titled group of rows; each row but the last gets a line under it. */
function Group({ title, rows }: { title: string; rows: (ListRowProps | null)[] }) {
  const shown = rows.filter((row): row is ListRowProps => row !== null);
  return (
    <>
      <SectionHeader title={title} />
      <View className="rounded-2xl border border-line bg-surface px-3">
        {shown.map((row, i) => (
          <ListRow key={row.title} {...row} separator={i < shown.length - 1} />
        ))}
      </View>
    </>
  );
}

function PremiumBanner() {
  const { t } = useTranslation();
  return (
    <Tap
      label={`${t('profile.premiumTitle')}. ${t('profile.premiumBody')}`}
      onPress={() => router.push('/paywall')}
      className="mt-3 flex-row items-center gap-3 rounded-2xl border border-line bg-surface2 px-3.5 py-3"
    >
      <View className="items-center justify-center rounded-xl" style={{ width: 40, height: 40 }}>
        <Icon name="crown" size={22} tone="accentInk" />
      </View>
      <View className="flex-1">
        <AppText weight="semibold" size={15} className="text-ink">
          {t('profile.premiumTitle')}
        </AppText>
        <AppText size={12} className="mt-0.5 text-ink2">
          {t('profile.premiumBody')}
        </AppText>
      </View>
      <Icon name="chevron-end" size={18} tone="lineStrong" />
    </Tap>
  );
}

/** Development and preview builds only: switches for testing, never in the store app. */
function DevGroup() {
  const { t } = useTranslation();
  const devPremium = useDevPremium((state) => state.enabled);
  const setDevPremium = useDevPremium((state) => state.setEnabled);
  const [sentrySent, setSentrySent] = useState(false);
  const db = useUserDb();
  const [cleared, setCleared] = useState(false);
  const clearData = () =>
    Alert.alert(t('debug.resetTitle'), t('debug.resetBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('debug.resetConfirm'),
        style: 'destructive',
        onPress: () =>
          void clearUserData(db)
            .then(() => {
              setCleared(true);
              notifyUserDataChanged();
            })
            .catch((error: unknown) => reportError(error, 'debug.clearUserData')),
      },
    ]);
  const toggle: ReactNode = (
    <Toggle value={devPremium} onValueChange={setDevPremium} label={t('debug.premiumPreview')} />
  );
  return (
    <Group
      title={t('profile.dev')}
      rows={[
        { title: t('debug.premiumPreview'), icon: 'crown', iconTone: TONES.gold, trailing: toggle },
        {
          title: t('profile.statesPreview'),
          icon: 'sliders',
          iconTone: TONES.grey,
          onPress: () => router.push('/dev/states'),
        },
        {
          title: t('debug.contentVersion'),
          value: CONTENT_DB_VERSION,
          icon: 'layers',
          iconTone: TONES.grey,
        },
        {
          title: cleared ? t('debug.resetDone') : t('debug.resetData'),
          icon: 'trash',
          iconTone: TONES.red,
          onPress: clearData,
        },
        {
          title: sentrySent ? t('debug.sentrySent') : t('debug.sentryTest'),
          icon: 'warn',
          iconTone: TONES.red,
          onPress: () => {
            Sentry.captureException(new Error('Rosihun: Sentry test error (Phase 0)'));
            setSentrySent(true);
          },
        },
      ]}
    />
  );
}

/**
 * Profile (Profile.dc.html; the Arabic tab is «الإعدادات», AR-Settings.dc.html): the week, Premium, the
 * results history, the app settings, data, about us, and test switches in test builds.
 */
export function ProfileScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const premium = usePremium();
  const theme = useSettings((state) => state.theme);
  const arabicFont = useSettings((state) => state.reading.arabicFont);
  const about = useAbout();
  const contacts = about.status === 'ready' ? about.data?.contacts : undefined;
  const reminder = useSettings((state) => state.reminder);
  const analytics = useSettings((state) => state.analytics);
  const setAnalytics = useSettings((state) => state.setAnalytics);
  const introSound = useSettings((state) => state.introSound);
  const setIntroSound = useSettings((state) => state.setIntroSound);
  const notificationsAllowed = useNotificationsAllowed(reminder);
  const [sheet, setSheet] = useState<
    'language' | 'theme' | 'reminder' | 'backup' | 'restore' | null
  >(null);

  return (
    <Screen>
      <ScreenHeader large title={t('tabs.profile')} />
      <View className="mt-2.5">
        <WeeklyGoalCard />
      </View>
      {premium ? null : <PremiumBanner />}

      <Group
        title={t('profile.progress')}
        rows={[
          {
            title: t('profile.history'),
            icon: 'list',
            iconTone: TONES.green,
            onPress: () => router.push('/history'),
          },
        ]}
      />

      <Group
        title={t('profile.app')}
        rows={[
          {
            title: t('settings.language'),
            value: t(`languages.${language}`),
            icon: 'globe',
            iconTone: TONES.grey,
            onPress: () => setSheet('language'),
          },
          {
            title: t('profile.fonts'),
            value: t(`fonts.${arabicFont}`),
            icon: 'type',
            iconTone: TONES.green,
            onPress: () => router.push('/settings/fonts'),
          },
          {
            title: t('profile.introSound'),
            subtitle: t('profile.introSoundHint'),
            icon: 'volume',
            iconTone: TONES.gold,
            trailing: (
              <Toggle
                value={introSound}
                onValueChange={setIntroSound}
                label={t('profile.introSound')}
                testID="intro-sound-switch"
              />
            ),
          },
          {
            title: t('profile.reminder'),
            // A reminder the phone won't show is "blocked", not a time.
            value: !reminder
              ? t('reminder.off')
              : notificationsAllowed === false
                ? t('reminder.blocked')
                : formatTime(reminder),
            icon: 'bell',
            iconTone: TONES.gold,
            onPress: () => setSheet('reminder'),
          },
          {
            title: t('settings.theme'),
            value: t(THEME_LABEL_KEYS[theme]),
            icon: 'moon',
            iconTone: TONES.green,
            onPress: () => setSheet('theme'),
          },
        ]}
      />
      <Group
        title={t('profile.data')}
        rows={[
          {
            title: t('profile.backup'),
            icon: 'download',
            iconTone: TONES.green,
            onPress: () => setSheet('backup'),
          },
          {
            title: t('profile.restore'),
            icon: 'refresh',
            iconTone: TONES.gold,
            onPress: () => setSheet('restore'),
          },
          {
            title: t('profile.analytics'),
            icon: 'eye',
            iconTone: TONES.grey,
            trailing: (
              <Toggle
                value={analytics}
                onValueChange={setAnalytics}
                label={t('profile.analytics')}
                testID="analytics-switch"
              />
            ),
          },
        ]}
      />
      <Group
        title={t('profile.about')}
        rows={[
          {
            title: t('profile.whoWeAre'),
            icon: 'info',
            iconTone: TONES.grey,
            onPress: () => router.push('/about'),
          },
          contacts?.email
            ? {
                title: t('profile.email'),
                value: contacts.email,
                icon: 'mail',
                iconTone: TONES.green,
                onPress: () => openLink(mailtoUrl(contacts.email ?? '')),
              }
            : null,
          contacts?.instagram
            ? {
                title: t('profile.instagram'),
                value: `@${contacts.instagram}`,
                icon: 'instagram',
                iconTone: TONES.red,
                onPress: () => openLink(instagramUrl(contacts.instagram ?? '')),
              }
            : null,
          {
            title: t('profile.privacyPolicy'),
            icon: 'lock',
            iconTone: TONES.grey,
            onPress: () => openLink(PRIVACY_POLICY_URL),
          },
          {
            title: t('profile.licences'),
            icon: 'info',
            iconTone: TONES.grey,
            onPress: () => router.push('/licences'),
          },
        ]}
      />
      {isProductionBuild() ? null : <DevGroup />}

      <View className="mb-6 mt-4 flex-row flex-wrap items-center justify-center gap-2">
        <MadrasaMark size={22} />
        <AppText weight="semibold" size={11} className="text-ink" style={{ letterSpacing: 1.8 }}>
          {t('welcome.madrasa')}
        </AppText>
        <AppText size={11} className="text-ink2">
          {`· ${t('profile.versionLine', { version: Constants.expoConfig?.version ?? '—' })}`}
        </AppText>
      </View>

      <LanguageSheet visible={sheet === 'language'} onClose={() => setSheet(null)} />
      <ThemeSheet visible={sheet === 'theme'} onClose={() => setSheet(null)} />
      <ReminderSheet visible={sheet === 'reminder'} onClose={() => setSheet(null)} />
      <BackupSheet visible={sheet === 'backup'} onClose={() => setSheet(null)} />
      {sheet === 'restore' ? <RestoreSheet onClose={() => setSheet(null)} /> : null}
    </Screen>
  );
}
