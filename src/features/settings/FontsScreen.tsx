import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { RadioDot } from '@/components/RadioDot';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { SizeStepper } from '@/features/reader/SizeStepper';
import { DEFAULT_READING, useSettings } from '@/stores/settings';
import { ARABIC_FONTS, LATIN_FONTS, latinReadingFamily } from '@/theme/fonts';
import { READER_SIZES } from '@/theme/reader';

/** The design's samples (Fonts.dc.html): a hadith with its harakat, and the Bismillah. */
const ARABIC_SAMPLE = 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ';
const BISMILLAH = 'بِسْمِ ٱللَّهِ';

/**
 * The reading defaults for every book (Fonts.dc.html): a sample, the Arabic and Latin fonts, the size.
 * Each book can still change them in the reader's display sheet.
 */
export function FontsScreen() {
  const { t } = useTranslation();
  const reading = useSettings((state) => state.reading);
  const setDefault = useSettings((state) => state.setReadingDefault);
  const size = reading.size;

  return (
    <Screen>
      <ScreenHeader title={t('profile.fonts')} />
      <View className="mt-2 rounded-2xl border border-line bg-surface px-4 py-3.5">
        <AppText size={12} className="text-ink2">
          {t('fontsScreen.sample')}
        </AppText>
        <ArabicText
          font={reading.arabicFont}
          size={READER_SIZES.arabic[size] ?? 20}
          leading={1.9}
          className="mt-1 text-primary"
        >
          {ARABIC_SAMPLE}
        </ArabicText>
        <AppText
          size={READER_SIZES.latin[size] ?? 17}
          leading={1.6}
          className="text-ink"
          style={{ fontFamily: latinReadingFamily(reading.latinFont, 'regular') }}
        >
          {t('fontsScreen.sampleLatin')}
        </AppText>
      </View>

      <SectionHeader title={t('fontsScreen.arabic')} />
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('fontsScreen.arabic')}
        className="rounded-2xl border border-line bg-surface px-3.5"
      >
        {ARABIC_FONTS.map((font, i) => {
          const on = font === reading.arabicFont;
          const standard = font === DEFAULT_READING.arabicFont;
          const name = t(`fonts.${font}`);
          return (
            <Tap
              key={font}
              role="radio"
              label={standard ? `${name}, ${t('fontsScreen.default')}` : name}
              selected={on}
              onPress={() => setDefault('arabicFont', font)}
              className={`flex-row items-center gap-3 ${i < ARABIC_FONTS.length - 1 ? 'border-b border-line' : ''}`}
              style={{ minHeight: 62 }}
            >
              <RadioDot on={on} />
              <View className="flex-1 py-2">
                <View className="flex-row flex-wrap items-center gap-1.5">
                  <AppText weight="medium" size={15} className="text-ink">
                    {name}
                  </AppText>
                  {standard ? (
                    <View>
                      <Chip label={t('fontsScreen.default')} tone="primary" />
                    </View>
                  ) : null}
                </View>
                <AppText size={12} className="mt-0.5 text-ink2">
                  {t(`fontsScreen.${font}Note`)}
                </AppText>
              </View>
              <ArabicText
                font={font}
                size={22}
                leading={1.6}
                className="text-ink"
                numberOfLines={1}
              >
                {BISMILLAH}
              </ArabicText>
            </Tap>
          );
        })}
      </View>

      <SectionHeader title={t('fontsScreen.latin')} />
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('fontsScreen.latin')}
        className="flex-row gap-2"
      >
        {LATIN_FONTS.map((font) => {
          const on = font === reading.latinFont;
          return (
            <Tap
              key={font}
              role="radio"
              label={t(`fonts.${font}`)}
              selected={on}
              onPress={() => setDefault('latinFont', font)}
              className={`flex-1 items-center justify-center rounded-[14px] ${on ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
              style={{ height: 64, borderWidth: on ? 1.5 : 1, gap: 2 }}
            >
              <AppText
                size={20}
                className="text-ink"
                style={{ fontFamily: latinReadingFamily(font, 'regular') }}
              >
                {/* eslint-disable-next-line rosihun/no-hardcoded-ui-text -- a type sample with the Uzbek letters, the same in every language */}
                Aa Öö Şş
              </AppText>
              <AppText weight="medium" size={12} className={on ? 'text-primary' : 'text-ink2'}>
                {t(`fonts.${font}`)}
              </AppText>
            </Tap>
          );
        })}
      </View>

      <View className="mt-5 flex-row items-baseline justify-between">
        <AppText weight="semibold" size={13} className="text-ink2">
          {t('fontsScreen.size')}
        </AppText>
        <AppText weight="semibold" size={13} className="text-ink">
          {t('reader.sizeValue', {
            latin: READER_SIZES.latin[size],
            arabic: READER_SIZES.arabic[size],
          })}
        </AppText>
      </View>
      <SizeStepper size={size} onChange={(next) => setDefault('size', next)} />

      <View className="mb-6 mt-3 flex-row items-start gap-2">
        <Icon name="info" size={16} tone="ink2" />
        <AppText size={12} leading={1.5} className="flex-1 text-ink2">
          {t('fontsScreen.note')}
        </AppText>
      </View>
    </Screen>
  );
}
