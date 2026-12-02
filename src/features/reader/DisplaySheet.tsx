import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { Toggle } from '@/components/Toggle';
import type { BookId } from '@/content/schema/book';
import type { ReadingDefaults } from '@/stores/settings';
import { useSettings } from '@/stores/settings';
import { ARABIC_FONTS, LATIN_FONTS, latinReadingFamily } from '@/theme/fonts';
import { READER_SIZES, READER_THEMES, readerThemeFor, type ReaderTheme } from '@/theme/reader';
import { useColors } from '@/theme/useColors';
import { useResolvedColorScheme } from '@/theme/useResolvedColorScheme';

import { useReading } from './useReading';

const THEME_ORDER: readonly ReaderTheme[] = ['light', 'sepia', 'dark'];
const THEME_LABEL = {
  light: 'reader.themeLight',
  sepia: 'reader.themeSepia',
  dark: 'reader.themeDark',
} as const;
const SPACING_VALUES = ['0', '1', '2'] as const;
const SIZE_STEPS = READER_SIZES.arabic.length;

function Label({ children, hint }: { children: string; hint?: string }) {
  return (
    <View className="flex-row items-baseline justify-between" style={{ marginTop: 16 }}>
      <AppText weight="semibold" size={13} className="text-ink2">
        {children}
      </AppText>
      {hint ? (
        <AppText size={12} className="text-ink2">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** One choice card of a radio group (theme, font). */
function Choice({
  label,
  selected,
  onPress,
  height,
  background,
  children,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  height: number;
  background?: string;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <Tap
      label={label}
      role="radio"
      selected={selected}
      onPress={onPress}
      className={`flex-1 items-center justify-center ${background ? '' : selected ? 'bg-primary-tint' : 'bg-surface'}`}
      style={{
        height,
        borderRadius: 12,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.primary : colors.line,
        backgroundColor: background,
        paddingHorizontal: 4,
      }}
    >
      {children}
    </Tap>
  );
}

export type DisplaySheetProps = { visible: boolean; onClose: () => void; bookId: BookId };

/** "Display & font" (ReaderSettings.dc.html): the page colours, fonts, spacing, size and harakat of this book. */
export function DisplaySheet({ visible, onClose, bookId }: DisplaySheetProps) {
  const { t } = useTranslation();
  const reading = useReading(bookId);
  const setBookReading = useSettings((state) => state.setBookReading);
  const theme = readerThemeFor(reading.theme, useResolvedColorScheme());
  const set = <K extends keyof ReadingDefaults>(key: K, value: ReadingDefaults[K]) =>
    setBookReading(bookId, key, value);
  const size = reading.size;

  return (
    <Sheet visible={visible} onClose={onClose} title={t('reader.displayTitle')}>
      <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
        <Label>{t('reader.theme')}</Label>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('reader.theme')}
          className="flex-row"
          style={{ gap: 8, marginTop: 8 }}
        >
          {THEME_ORDER.map((option) => (
            <Choice
              key={option}
              label={t(THEME_LABEL[option])}
              selected={option === theme}
              onPress={() => set('theme', option)}
              height={48}
              background={READER_THEMES[option].bg}
            >
              <View className="flex-row items-center" style={{ gap: 8 }}>
                <AppText
                  size={16}
                  style={{
                    color: READER_THEMES[option].ink,
                    fontFamily: latinReadingFamily('notoSerif', 'regular'),
                  }}
                >
                  Aa
                </AppText>
                <AppText weight="medium" size={14} style={{ color: READER_THEMES[option].ink }}>
                  {t(THEME_LABEL[option])}
                </AppText>
              </View>
            </Choice>
          ))}
        </View>

        <Label hint={t('reader.forThisBook')}>{t('reader.arabicFont')}</Label>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('reader.arabicFont')}
          className="flex-row"
          style={{ gap: 8, marginTop: 8 }}
        >
          {ARABIC_FONTS.map((font) => {
            const selected = font === reading.arabicFont;
            return (
              <Choice
                key={font}
                label={t(`fonts.${font}`)}
                selected={selected}
                onPress={() => set('arabicFont', font)}
                height={76}
              >
                <ArabicText
                  font={font}
                  size={22}
                  leading={1.5}
                  className="text-ink"
                  style={{ textAlign: 'center' }}
                >
                  عِلْمٌ
                </ArabicText>
                <AppText
                  weight={selected ? 'semibold' : 'medium'}
                  size={11}
                  className={selected ? 'text-primary' : 'text-ink2'}
                  numberOfLines={1}
                >
                  {t(`fonts.${font}`)}
                </AppText>
              </Choice>
            );
          })}
        </View>

        <Label>{t('reader.latinFont')}</Label>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('reader.latinFont')}
          className="flex-row"
          style={{ gap: 8, marginTop: 8 }}
        >
          {LATIN_FONTS.map((font) => {
            const selected = font === reading.latinFont;
            return (
              <Choice
                key={font}
                label={t(`fonts.${font}`)}
                selected={selected}
                onPress={() => set('latinFont', font)}
                height={48}
              >
                <View className="flex-row items-center" style={{ gap: 10 }}>
                  <AppText
                    size={18}
                    className="text-ink"
                    style={{ fontFamily: latinReadingFamily(font, 'regular') }}
                  >
                    Aa
                  </AppText>
                  <AppText
                    weight={selected ? 'semibold' : 'medium'}
                    size={14}
                    className={selected ? 'text-primary' : 'text-ink2'}
                  >
                    {t(`fonts.${font}`)}
                  </AppText>
                </View>
              </Choice>
            );
          })}
        </View>

        <Label>{t('reader.spacing')}</Label>
        <View style={{ marginTop: 8 }}>
          <Segmented
            label={t('reader.spacing')}
            value={SPACING_VALUES[reading.spacing] ?? '1'}
            onChange={(value) => set('spacing', Number(value))}
            options={[
              { value: '0', label: t('reader.spacingCompact') },
              { value: '1', label: t('reader.spacingNormal') },
              { value: '2', label: t('reader.spacingWide') },
            ]}
          />
        </View>

        <View className="flex-row items-baseline justify-between" style={{ marginTop: 16 }}>
          <AppText weight="semibold" size={13} className="text-ink2">
            {t('reader.size')}
          </AppText>
          <AppText weight="semibold" size={13} className="text-ink">
            {t('reader.sizeValue', {
              latin: READER_SIZES.latin[size],
              arabic: READER_SIZES.arabic[size],
            })}
          </AppText>
        </View>
        <View className="flex-row items-center" style={{ gap: 12, marginTop: 6 }}>
          <IconButton
            icon="minus"
            label={t('reader.smaller')}
            variant="outline"
            disabled={size <= 0}
            onPress={() => set('size', size - 1)}
          />
          <View
            className="flex-1 flex-row items-center justify-between"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {Array.from({ length: SIZE_STEPS }, (_, step) => (
              <View
                key={step}
                className={step <= size ? 'bg-primary' : 'bg-line'}
                style={{ width: 8 + step * 2, height: 8 + step * 2, borderRadius: 8 }}
              />
            ))}
          </View>
          <IconButton
            icon="plus"
            label={t('reader.larger')}
            variant="outline"
            disabled={size >= SIZE_STEPS - 1}
            onPress={() => set('size', size + 1)}
          />
        </View>

        <View
          className="flex-row items-center justify-between border-t border-line"
          style={{ marginTop: 12, minHeight: 56, gap: 12 }}
        >
          <View className="flex-1">
            <AppText weight="medium" size={15} className="text-ink">
              {t('reader.harakat')}
            </AppText>
            <AppText size={12} className="text-ink2">
              {t('reader.harakatHint')}
            </AppText>
          </View>
          <Toggle
            value={reading.harakat}
            onValueChange={(value) => set('harakat', value)}
            label={t('reader.harakat')}
          />
        </View>

        <Tap
          label={t('reader.defaultFonts')}
          role="link"
          onPress={() => {
            onClose();
            router.push('/settings/fonts');
          }}
          className="flex-row items-center border-t border-line"
          style={{ minHeight: 48, gap: 10 }}
        >
          <Icon name="type" size={18} tone="primary" />
          <AppText weight="semibold" size={14} className="flex-1 text-primary">
            {t('reader.defaultFonts')}
          </AppText>
          <Icon name="chevron-end" size={18} tone="primary" />
        </Tap>
      </ScrollView>
    </Sheet>
  );
}
