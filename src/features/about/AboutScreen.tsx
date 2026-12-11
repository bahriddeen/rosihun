import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import type { IconName } from '@/components/icons';
import { LogoMark, Wordmark } from '@/components/Logo';
import { MadrasaMark } from '@/components/MadrasaMark';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { QueryView } from '@/content/QueryView';
import { useSettings } from '@/stores/settings';
import { latinReadingFamily } from '@/theme/fonts';

import type { AboutParts, Block } from './htmlBlocks';
import { instagramUrl, mailtoUrl, openLink, useAbout } from './useAbout';

/** The design gives each section heading an icon (About.dc.html); the pages have four, in this order. */
const SECTION_ICONS: readonly IconName[] = ['target', 'open-book', 'layers', 'mail'];

/**
 * Body text: the Latin pages are set in the reading font (Noto Serif by default), as in the design;
 * Arabic quotes in a Latin page are set in Naskh; the Arabic page uses the UI font.
 */
function Text({ block, size, className }: { block: Block; size: number; className: string }) {
  const language = useUiLanguage();
  const latinFont = useSettings((state) => state.reading.latinFont);
  if (block.arabic && language !== 'ar') {
    return (
      <ArabicText font="naskh" size={Math.round(size * 1.2)} className={className}>
        {block.text}
      </ArabicText>
    );
  }
  return (
    <AppText
      size={size}
      leading={1.6}
      className={className}
      style={
        language === 'ar' ? undefined : { fontFamily: latinReadingFamily(latinFont, 'regular') }
      }
    >
      {block.text}
    </AppText>
  );
}

/** h2 / h3 / paragraphs; the paragraphs under an h3 (lists of works) sit in one card, as in the design. */
function Body({ blocks }: { blocks: readonly Block[] }) {
  const out: ReactNode[] = [];
  let card: Block[] = [];
  let underH3 = false;
  let section = 0;
  const flush = () => {
    if (card.length === 0) return;
    const rows = card;
    out.push(
      <View
        key={`card-${out.length}`}
        className="mt-2 rounded-2xl border border-line bg-surface px-3.5"
      >
        {rows.map((block, i) => (
          <View key={i} className={`py-2.5 ${i < rows.length - 1 ? 'border-b border-line' : ''}`}>
            <Text block={block} size={15} className="text-ink" />
          </View>
        ))}
      </View>,
    );
    card = [];
  };
  blocks.forEach((block, i) => {
    if (block.kind === 'h2') {
      flush();
      underH3 = false;
      out.push(
        <View key={i} className="mt-9 flex-row items-center gap-2.5">
          <View
            className="items-center justify-center rounded-[10px] bg-primary-tint"
            style={{ width: 32, height: 32 }}
          >
            <Icon name={SECTION_ICONS[section] ?? 'info'} size={18} tone="primary" />
          </View>
          <AppText
            accessibilityRole="header"
            weight="semibold"
            size={20}
            leading={1.3}
            className="flex-1 text-ink"
          >
            {block.text}
          </AppText>
        </View>,
      );
      section += 1;
    } else if (block.kind === 'h3') {
      flush();
      underH3 = true;
      out.push(
        <AppText
          key={i}
          accessibilityRole="header"
          weight="semibold"
          size={16}
          className="mt-5 text-ink"
        >
          {block.text}
        </AppText>,
      );
    } else if (underH3) {
      card.push(block);
    } else if (block.kind === 'li') {
      out.push(
        <View key={i} className="mt-2 flex-row gap-2">
          <AppText size={16} className="text-primary">
            •
          </AppText>
          <View className="flex-1">
            <Text block={block} size={16} className="text-ink" />
          </View>
        </View>,
      );
    } else {
      out.push(
        <View key={i} className="mt-3">
          <Text block={block} size={16} className="text-ink" />
        </View>,
      );
    }
  });
  flush();
  return <>{out}</>;
}

function ContactRow({
  icon,
  label,
  value,
  url,
  last,
}: {
  icon: IconName;
  label: string;
  value: string;
  url: string;
  last: boolean;
}) {
  return (
    <Tap
      label={`${label}, ${value}`}
      role="link"
      onPress={() => openLink(url)}
      className={`flex-row items-center gap-3 ${last ? '' : 'border-b border-line'}`}
      style={{ minHeight: 64 }}
    >
      <View
        className="items-center justify-center rounded-xl bg-primary-tint"
        style={{ width: 40, height: 40 }}
      >
        <Icon name={icon} size={20} tone="primary" />
      </View>
      <View className="flex-1">
        <AppText size={12} className="text-ink2">
          {label}
        </AppText>
        <AppText
          weight="medium"
          size={15}
          className="mt-px text-ink"
          style={{ writingDirection: 'ltr' }}
        >
          {value}
        </AppText>
      </View>
      <Icon name="chevron-end" size={16} tone="lineStrong" />
    </Tap>
  );
}

function About({ parts }: { parts: AboutParts }) {
  const { t } = useTranslation();
  const { email, instagram } = parts.contacts;
  // The Bismillah first, then the praise, as the design shows them.
  const opening = [...parts.opening].sort(
    (a, b) => Number(b.text.includes('بِسْمِ')) - Number(a.text.includes('بِسْمِ')),
  );
  const [verse, ...afterVerse] = parts.closing;
  return (
    <>
      <View className="items-center">
        {opening.map((block, i) => (
          <ArabicText
            key={i}
            font="uthman"
            size={block.text.includes('بِسْمِ') ? 26 : 15}
            leading={1.8}
            className={block.text.includes('بِسْمِ') ? 'text-primary' : 'text-ink2'}
            style={{ textAlign: 'center' }}
          >
            {block.text}
          </ArabicText>
        ))}
      </View>

      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('about.logos')}
        className="mt-5 flex-row items-center justify-center rounded-[20px] border border-line bg-surface p-4"
        style={{ gap: 12 }}
      >
        {/* Sized to fit a 360 pt phone; the text keeps its size whatever the phone's text setting. */}
        <View className="flex-row items-center gap-2">
          <LogoMark size={30} />
          <View className="items-center gap-0.5">
            <Wordmark script="arabic" height={9} />
            <Wordmark script="latin" height={11} />
          </View>
        </View>
        <View className="bg-line" style={{ width: 1, height: 30 }} />
        <View className="flex-row items-center gap-1.5">
          <MadrasaMark size={26} />
          <AppText
            weight="bold"
            size={9}
            maxFontSizeMultiplier={1}
            className="text-ink"
            style={{ letterSpacing: 1, writingDirection: 'ltr' }}
          >
            {t('welcome.madrasa')}
          </AppText>
        </View>
      </View>

      {parts.title ? (
        <AppText
          accessibilityRole="header"
          weight="semibold"
          size={28}
          leading={1.25}
          className="mt-7 text-ink"
        >
          {parts.title}
        </AppText>
      ) : null}
      <Body blocks={parts.body} />

      {email || instagram ? (
        <View className="mt-3.5 rounded-2xl border border-line bg-surface px-3.5">
          {email ? (
            <ContactRow
              icon="mail"
              label={t('profile.email')}
              value={email}
              url={mailtoUrl(email)}
              last={!instagram}
            />
          ) : null}
          {instagram ? (
            <ContactRow
              icon="instagram"
              label={t('profile.instagram')}
              value={`@${instagram}`}
              url={instagramUrl(instagram)}
              last
            />
          ) : null}
        </View>
      ) : null}
      {email ? (
        <View className="mt-3">
          <Button
            label={t('about.reportError')}
            icon="report"
            size="lg"
            block
            onPress={() => openLink(mailtoUrl(email, t('about.reportSubject')))}
          />
        </View>
      ) : null}

      {verse ? (
        <View className="mt-11 items-center border-t border-line pt-7">
          <ArabicText
            font="uthman"
            size={25}
            leading={1.9}
            className="text-primary"
            style={{ textAlign: 'center' }}
          >
            {verse.text}
          </ArabicText>
          {afterVerse.map((block, i) => (
            <AppText
              key={i}
              size={15}
              leading={1.6}
              className="mt-2.5 text-center text-neutral-ink"
            >
              {block.text}
            </AppText>
          ))}
        </View>
      ) : null}
    </>
  );
}

/** "Who we are" (About.dc.html): the client's About page in the UI language, with the design's chrome. */
export function AboutScreen() {
  const { t } = useTranslation();
  const about = useAbout();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  return (
    <Screen>
      <View className="flex-row" style={{ minHeight: 44, marginTop: 8, marginStart: -12 }}>
        <IconButton icon="back" label={t('common.back')} onPress={back} />
      </View>
      <QueryView
        state={about}
        render={(parts) => (parts === null ? <StateView kind="empty" /> : <About parts={parts} />)}
      />
      <View style={{ height: 44 }} />
    </Screen>
  );
}
