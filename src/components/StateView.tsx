import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import type { ColorToken } from '@/theme/tokens';
import { useColors } from '@/theme/useColors';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import type { IconName } from './icons';

export type StateKind = 'loading' | 'empty' | 'error' | 'offline' | 'locked' | 'soon';

const LOOK: Record<
  Exclude<StateKind, 'loading'>,
  { icon: IconName; box: string; fg: ColorToken }
> = {
  empty: { icon: 'folder', box: 'bg-surface2', fg: 'ink2' },
  error: { icon: 'warn', box: 'bg-wrong-bg', fg: 'wrongInk' },
  offline: { icon: 'globe', box: 'bg-missed-bg', fg: 'missedInk' },
  // Tokens.dc.html "Locked / queued": the neutral state colours.
  locked: { icon: 'lock', box: 'bg-neutral-bg', fg: 'neutralInk' },
  soon: { icon: 'clock', box: 'bg-primary-tint', fg: 'primary' },
};

export type StateViewProps = {
  kind: StateKind;
  /** Defaults to `states.<kind>.title`. */
  title?: string;
  /** Defaults to `states.<kind>.body`; pass null for no body. */
  body?: string | null;
  icon?: IconName;
  action?: { label: string; onPress: () => void };
  /** Inside a card or list instead of filling the screen. */
  compact?: boolean;
  testID?: string;
};

/** The screen states every screen must handle (AGENTS.md rule 4): loading, empty, error, offline, locked, soon. */
export function StateView({
  kind,
  title,
  body,
  icon,
  action,
  compact = false,
  testID,
}: StateViewProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const container = compact ? 'items-center py-8 px-4' : 'flex-1 items-center justify-center px-8';

  if (kind === 'loading') {
    const label = title ?? t('states.loading.title');
    return (
      <View className={container} testID={testID}>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel={label} />
        <AppText
          size={14}
          className="mt-3 text-ink2"
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {label}
        </AppText>
      </View>
    );
  }

  const look = LOOK[kind];
  const text = body === undefined ? t(`states.${kind}.body`) : body;
  return (
    <View className={container} testID={testID}>
      <View
        className={`items-center justify-center ${look.box}`}
        style={{ width: 56, height: 56, borderRadius: 28 }}
      >
        <Icon name={icon ?? look.icon} size={26} tone={look.fg} />
      </View>
      <AppText
        accessibilityRole="header"
        weight="semibold"
        size={17}
        className="mt-4 text-center text-ink"
      >
        {title ?? t(`states.${kind}.title`)}
      </AppText>
      {text ? (
        <AppText size={14} className="mt-1.5 text-center text-ink2">
          {text}
        </AppText>
      ) : null}
      {action ? (
        <View className="mt-5">
          <Button
            label={action.label}
            onPress={action.onPress}
            variant={kind === 'locked' ? 'primary' : 'secondary'}
          />
        </View>
      ) : null}
    </View>
  );
}
