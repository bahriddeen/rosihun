import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { i18n, initI18n } from '@/lib/i18n';

import { AppText } from '../AppText';
import { ArabicText } from '../ArabicText';

const styleOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style);

describe('AppText', () => {
  afterEach(async () => {
    await i18n.changeLanguage('uz');
  });

  test('Uzbek: Inter by weight, the design size', async () => {
    initI18n('uz');
    await render(
      <AppText weight="semibold" size={15}>
        Salom
      </AppText>,
    );
    expect(styleOf('Salom')).toMatchObject({
      fontFamily: 'Inter_600SemiBold',
      fontSize: 15,
      lineHeight: 20,
    });
  });

  test('Arabic: IBM Plex Sans Arabic, 2 px larger', async () => {
    initI18n('ar');
    await render(
      <AppText weight="semibold" size={15}>
        مرحبا
      </AppText>,
    );
    expect(styleOf('مرحبا')).toMatchObject({
      fontFamily: 'IBMPlexSansArabic_600SemiBold',
      fontSize: 17,
      lineHeight: 26,
    });
  });

  test('leading overrides the line height factor', async () => {
    initI18n('uz');
    await render(
      <AppText size={20} leading={1.2}>
        Sarlavha
      </AppText>,
    );
    expect(styleOf('Sarlavha')).toMatchObject({ fontSize: 20, lineHeight: 24 });
  });

  test('without size it leaves the size to the style', async () => {
    initI18n('uz');
    await render(<AppText>Matn</AppText>);
    expect(styleOf('Matn').fontSize).toBeUndefined();
  });
});

describe('ArabicText', () => {
  test('is always right-to-left, in the chosen reading font, with reading line height', async () => {
    initI18n('uz');
    await render(
      <ArabicText font="naskh" size={22}>
        كتاب الطهارة
      </ArabicText>,
    );
    expect(styleOf('كتاب الطهارة')).toMatchObject({
      fontFamily: 'NotoNaskhArabic_400Regular',
      fontSize: 22,
      lineHeight: 42,
      writingDirection: 'rtl',
      textAlign: 'right',
    });
  });

  test('can hide the vowel marks', async () => {
    await render(
      <ArabicText font="uthman" size={22} harakat={false}>
        مَسْحِ
      </ArabicText>,
    );
    expect(screen.getByText('مسح')).toBeTruthy();
  });
});
