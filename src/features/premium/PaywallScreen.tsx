import { router, useLocalSearchParams } from 'expo-router';
import type { ParseKeys } from 'i18next';
import { useEffect, useState } from 'react';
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
import {
  buyPremium,
  loadOffer,
  type Offer,
  type PurchaseOutcome,
  restorePremium,
  type RestoreOutcome,
} from './purchases';
import { usePremium } from './usePremium';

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

/** What to tell the user after a purchase or restore (nothing for a cancel, or when Premium opened). */
const PURCHASE_NOTES: Record<PurchaseOutcome, ParseKeys | null> = {
  bought: null,
  cancelled: null,
  pending: 'paywall.pending',
  offline: 'paywall.offline',
  notAllowed: 'paywall.notAllowed',
  failed: 'paywall.failed',
};
export const RESTORE_NOTES: Record<RestoreOutcome, ParseKeys | null> = {
  restored: null,
  nothing: 'paywall.restoreNothing',
  offline: 'paywall.offline',
  failed: 'paywall.restoreFailed',
  notSetUp: 'paywall.notYet',
};

/** The store's offer, its price, and the purchase or restore in progress with its result. */
function usePurchase() {
  const [offer, setOffer] = useState<Offer | 'loading'>('loading');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<ParseKeys | null>(null);
  useEffect(() => {
    void loadOffer().then(setOffer);
  }, []);
  const reload = () => {
    setOffer('loading');
    void loadOffer().then(setOffer);
  };

  const run = (action: () => Promise<ParseKeys | null>) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    void action().then((next) => {
      setNote(next);
      setBusy(false);
    });
  };
  const buy = () => {
    if (typeof offer === 'object' && offer.kind === 'ready') {
      const pkg = offer.pkg;
      run(async () => PURCHASE_NOTES[await buyPremium(pkg)]);
    }
  };
  const restore = () => run(async () => RESTORE_NOTES[await restorePremium()]);
  return { offer, busy, note, reload, buy, restore };
}

/** Shown instead of the offer once Premium is open (just bought, restored, or already owned). */
function Done() {
  const { t } = useTranslation();
  return (
    <View className="items-center px-2 pt-6">
      <View
        className="items-center justify-center rounded-full bg-correct-bg"
        style={{ width: 56, height: 56 }}
      >
        <Icon name="check" size={28} tone="correctInk" />
      </View>
      <AppText
        accessibilityRole="header"
        weight="semibold"
        size={20}
        className="mt-3 text-center text-ink"
      >
        {t('paywall.doneTitle')}
      </AppText>
      <AppText size={15} leading={1.5} className="mt-1.5 text-center text-ink2">
        {t('paywall.doneBody')}
      </AppText>
    </View>
  );
}

/**
 * Premium (Paywall.dc.html), with the one lifetime plan of PLAN.md §8 Q1: the store's price, Buy
 * and Restore (RevenueCat), a message for every result, and "Premium is open" once it is. A build
 * without a RevenueCat key says purchases are not on yet.
 */
export function PaywallScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ item?: string }>();
  const item = parseAccessItem(params.item);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const premium = usePremium();
  const { offer, busy, note, reload, buy, restore } = usePurchase();
  const kind = offer === 'loading' ? 'loading' : offer.kind;
  const price = offer === 'loading' ? '…' : offer.kind === 'ready' ? offer.price : '—';
  const priceNote =
    offer === 'loading' || offer.kind === 'ready'
      ? null
      : offer.kind === 'notSetUp'
        ? t('paywall.priceLater')
        : t(offer.offline ? 'paywall.offlinePrice' : 'paywall.priceFailed');
  const restoreOn = !busy && kind !== 'notSetUp' && kind !== 'loading';

  return (
    <View className="flex-1 bg-bg">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 16 }}>
        <SafeAreaView edges={['top']} className="bg-primary">
          <View style={COLUMN} className="px-5 pb-5">
            <View className="flex-row items-center justify-between" style={{ height: 52 }}>
              {premium ? (
                <View />
              ) : (
                <Tap
                  label={
                    kind === 'notSetUp'
                      ? t('paywall.linkSoon', { name: t('profile.restore') })
                      : t('profile.restore')
                  }
                  onPress={restore}
                  disabled={!restoreOn}
                  className="justify-center"
                  style={{ height: 44 }}
                >
                  <AppText
                    weight="semibold"
                    size={14}
                    className="text-on-primary"
                    style={{ opacity: restoreOn ? 1 : 0.6 }}
                  >
                    {t('profile.restore')}
                  </AppText>
                </Tap>
              )}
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
          {premium ? <Done /> : null}
          {premium
            ? null
            : PERKS.map((perk) => (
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

          {premium ? null : (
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
                  {price}
                </AppText>
              </Tap>
              {priceNote ? (
                <AppText size={12} className="mt-1.5 text-ink2">
                  {priceNote}
                </AppText>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} className="bg-bg">
        <View style={COLUMN} className="px-5 pb-3 pt-3">
          {premium ? (
            <Button label={t('paywall.continue')} size="lg" block onPress={close} />
          ) : kind === 'unavailable' ? (
            <Button label={t('common.retry')} icon="refresh" size="lg" block onPress={reload} />
          ) : (
            <Button
              label={t('paywall.buy')}
              icon="crown"
              size="lg"
              block
              disabled={kind !== 'ready' || busy}
              onPress={buy}
            />
          )}
          {premium ? null : (
            <AppText
              weight="medium"
              size={12}
              accessibilityLiveRegion="polite"
              className="mt-2 text-center text-ink2"
            >
              {busy
                ? t('paywall.working')
                : note
                  ? t(note)
                  : kind === 'notSetUp'
                    ? t('paywall.notYet')
                    : ''}
            </AppText>
          )}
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
