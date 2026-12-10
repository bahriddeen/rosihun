import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { renderWithProviders } from '@/test-utils/render';

import { RichTextView } from '../RichTextView';

describe('RichTextView', () => {
  test('an Uzbek question starting with an Arabic word gets a left-to-right mark in front', async () => {
    await renderWithProviders(
      <RichTextView
        size={22}
        text={[{ text: 'الفقير', arabic: true }, { text: ' (faqir) kim?' }]}
      />,
    );
    expect(screen.getByText('\u200Eالفقير (faqir) kim?')).toBeTruthy();
  });

  test('a question starting with a Latin word is left as it is', async () => {
    await renderWithProviders(
      <RichTextView size={22} text={[{ text: 'Faqir ' }, { text: 'الفقير', arabic: true }]} />,
    );
    expect(screen.getByText('Faqir الفقير')).toBeTruthy();
  });

  test('on Android 7 the family picture uses look-alikes for emoji the phone cannot draw', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(24);
    await renderWithProviders(
      <RichTextView
        size={22}
        text={[{ text: 'Oila: ' }, { text: '👨 👩 🧒🧒 🧑', figure: true }]}
      />,
    );
    expect(screen.getByText('👨 👩 👦👦 👨')).toBeTruthy();
  });
});
