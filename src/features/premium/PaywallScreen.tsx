import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import type { IconName } from '@/components/icons';
import { Tap } from '@/components/Pressable';
import { RadioDot } from '@/components/RadioDot';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { getBook } from '@/content/queries';
import { useContentQuery } from '@/content/useContentQuery';
import { openLink, PRIVACY_POLICY_URL } from '@/features/about/useAbout';
import { COVER_COLORS } from '@/theme/tokens';

import { type AccessItem, parseAccessItem } from './access';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;
const PERKS = ['perkBooks', 'perkTests', 'perkFiqh', 'perkOffline'] as const;

/** A see-through layer in the header's text colour, behind the item box and the close button. */
function Veil({ opacity }: { opacity: number }) {
  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 rounded-xl bg-on-primary"
      style={{ opacity }}
    />
  );
}

/** "What brought you here": the locked book, test volume or fiqh chapter. */
function ItemLine({ item }: { item: AccessItem }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const bookId = item.kind === 'book' ? item.id : null;
  const book = useContentQuery(`book:${bookId ?? 'none'}`, (db) =>
    bookId ? getBook(db, bookId) : Promise.resolve(null),
  );
  let text: string | null = null;
  let icon: IconName = 'tests';
  if (item.kind === 'book') {
    const title = book.status === 'ready' ? book.data?.titles[language] : undefined;
    text = title ? t('paywall.itemBook', { title }) : null;
  } else if (item.kind === 'volume') {
    text = t('paywall.itemVolume', { volume: item.volume });
  } else {
    text = t('paywall.itemFiqh', { title: t(`fiqh.chapters.${item.chapter}.name`) });
    icon = 'chapter-test';
  }
  if (text === null) return null;
  return (
    <View className="mt-1.5 flex-row items-center gap-2.5 rounded-xl px-2.5 py-2">
      <Veil opacity={0.1} />
      {item.kind === 'book' ? (
        <Cover bookId={item.id} width={30} />
      ) : (
        <Icon name={icon} size={20} tone="onPrimary" />
      )}
      <AppText size={13} leading={1.4} className="flex-1 text-on-primary">
        {text}
      </AppText>
    </View>
  );
}

/**
 * Premium (Paywall.dc.html), with the one lifetime plan of PLAN.md §8 Q1. Purchases come in Phase 6:
 * until then the price shows "—" and the Buy button stays disabled with a note saying so.
 */
export function PaywallScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ item?: string }>();
  const item = parseAccessItem(params.item);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View className="flex-1 bg-bg">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }}>
        <SafeAreaView edges={['top']} className="bg-primary">
          <View style={COLUMN} className="px-5 pb-5">
            <View className="flex-row items-center justify-between" style={{ height: 52 }}>
              <Tap
                label={t('paywall.linkSoon', { name: t('profile.restore') })}
                onPress={() => undefined}
                disabled
                className="justify-center"
                style={{ height: 44 }}
              >
                <AppText
                  weight="semibold"
                  size={14}
                  className="text-on-primary"
                  style={{ opacity: 0.6 }}
                >
                  {t('profile.restore')}
                </AppText>
              </Tap>
              <View className="rounded-full">
                <Veil opacity={0.12} />
                <IconButton
                  icon="close"
                  label={t('common.close')}
                  variant="onPrimary"
                  onPress={close}
                />
              </View>
            </View>
            {item ? <ItemLine item={item} /> : null}
            <View className="mt-4 flex-row items-center gap-2">
              <Icon name="crown" size={18} color={COVER_COLORS.title} />
              <AppText weight="semibold" size={13} style={{ color: COVER_COLORS.title }}>
                {t('paywall.brand')}
              </AppText>
            </View>
            <AppText
              accessibilityRole="header"
              weight="semibold"
              size={24}
              leading={1.25}
              className="mt-1.5 text-on-primary"
            >
              {t('paywall.title')}
            </AppText>
          </View>
        </SafeAreaView>

        <View style={COLUMN} className="px-5 pt-4">
          {PERKS.map((perk) => (
            <View key={perk} className="flex-row items-center gap-3 py-1.5">
              <View
                className="items-center justify-center rounded-full bg-surface2"
                style={{ width: 28, height: 28 }}
              >
                <Icon name="check" size={16} tone="accentInk" />
              </View>
              <AppText size={15} className="flex-1 text-ink">
                {t(`paywall.${perk}`)}
              </AppText>
            </View>
          ))}

          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('paywall.plan')}
            className="mt-3.5"
          >
            <Tap
              role="radio"
              label={`${t('paywall.lifetime')}, ${t('paywall.lifetimeNote')}`}
              selected
              onPress={() => undefined}
              className="flex-row items-center gap-3 rounded-2xl border-primary bg-surface px-3.5 py-2.5"
              style={{ minHeight: 60, borderWidth: 1.5 }}
            >
              <RadioDot on />
              <View className="flex-1">
                <AppText weight="semibold" size={15} className="text-ink">
                  {t('paywall.lifetime')}
                </AppText>
                <AppText size={12} className="mt-0.5 text-ink2">
                  {t('paywall.lifetimeNote')}
                </AppText>
              </View>
              <AppText weight="semibold" size={15} className="text-ink">
                —
              </AppText>
            </Tap>
            <AppText size={12} className="mt-1.5 text-ink2">
              {t('paywall.priceLater')}
            </AppText>
          </View>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} className="bg-bg">
        <View style={COLUMN} className="px-5 pb-3 pt-3">
          <Button
            label={t('paywall.buy')}
            icon="crown"
            size="lg"
            block
            disabled
            onPress={() => undefined}
          />
          <AppText weight="medium" size={12} className="mt-2 text-center text-ink2">
            {t('paywall.notYet')}
          </AppText>
          <AppText size={11} leading={1.5} className="mt-1.5 text-center text-ink2">
            {t('paywall.storeNote')}
          </AppText>
          <View className="mt-1.5 flex-row justify-center gap-4">
            <AppText
              size={12}
              className="text-neutral-ink"
              accessibilityLabel={t('paywall.linkSoon', { name: t('paywall.terms') })}
            >
              {t('paywall.terms')}
            </AppText>
            <Tap
              label={t('paywall.privacy')}
              role="link"
              onPress={() => openLink(PRIVACY_POLICY_URL)}
            >
              <AppText size={12} className="text-primary">
                {t('paywall.privacy')}
              </AppText>
            </Tap>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
