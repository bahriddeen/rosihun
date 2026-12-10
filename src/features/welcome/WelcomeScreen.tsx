import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Button } from '@/components/Button';
import { LogoMark, Wordmark } from '@/components/Logo';
import { MadrasaMark } from '@/components/MadrasaMark';
import { Tap } from '@/components/Pressable';
import { LANGUAGES, type Language } from '@/lib/i18n/languages';
import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { reportError } from '@/lib/reportError';
import { useSettings } from '@/stores/settings';

/** The verse the app is named after (Āl ʿImrān 3:7): "those firmly grounded in knowledge". */
const VERSE = 'وَالرَّاسِخُونَ فِي الْعِلْمِ';

/**
 * The first screen (Main.dc.html): pick the interface language, see the logo and the verse, start.
 * Picking Arabic restarts the app once (right-to-left); Welcome then shows again, in Arabic.
 */
export function WelcomeScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const setLanguage = useSettings((state) => state.setLanguage);
  const setOnboarded = useSettings((state) => state.setOnboarded);

  const pick = (next: Language) => {
    if (next === language) return;
    switchLanguage(next).catch((error: unknown) => reportError(error, 'welcome.language'));
  };

  const start = () => {
    // The device language may have been shown without being chosen: keep it as the choice.
    setLanguage(language);
    setOnboarded();
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      {/* Scrolls when the screen is short (a phone on its side, large text), so Start stays reachable. */}
      <ScrollView
        testID="welcome-scroll"
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingBottom: 12,
        }}
      >
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('welcome.languageLabel')}
          className="flex-row self-end border border-line bg-surface"
          style={{ marginTop: 16, borderRadius: 12, padding: 3, gap: 2 }}
        >
          {LANGUAGES.map((code) => {
            const selected = code === language;
            return (
              <Tap
                key={code}
                label={t(`languages.${code}`)}
                role="radio"
                selected={selected}
                onPress={() => pick(code)}
                className={`items-center justify-center ${selected ? 'bg-primary' : ''}`}
                style={{ minWidth: 44, height: 34, borderRadius: 9, paddingHorizontal: 8 }}
              >
                <AppText
                  weight="semibold"
                  size={13}
                  className={selected ? 'text-on-primary' : 'text-neutral-ink'}
                >
                  {code.toUpperCase()}
                </AppText>
              </Tap>
            );
          })}
        </View>

        <View className="flex-1" />
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('common.appName')}
          className="items-center"
        >
          <LogoMark size={146} />
          <View style={{ marginTop: 14 }}>
            <Wordmark script="arabic" height={24} />
          </View>
          <View style={{ marginTop: 8 }}>
            <Wordmark script="latin" height={27} />
          </View>
        </View>
        <ArabicText
          font="uthman"
          size={24}
          leading={1.6}
          className="text-neutral-ink"
          style={{ marginTop: 16, textAlign: 'center' }}
        >
          {VERSE}
        </ArabicText>
        <AppText size={14} className="text-center text-ink2">
          {t('welcome.tagline')}
        </AppText>
        <View className="flex-1" />

        {/* As wide as on a phone: a full-width button looks lost on a tablet. */}
        <View style={{ width: '100%', maxWidth: 440 }}>
          <Button label={t('welcome.start')} onPress={start} size="lg" block />
        </View>
        <View className="flex-row items-center" style={{ marginTop: 16, gap: 10 }}>
          <MadrasaMark size={30} />
          <AppText
            weight="semibold"
            style={{ fontSize: 11, letterSpacing: 2.2 }}
            className="text-ink"
          >
            {t('welcome.madrasa')}
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
