import { fireEvent, screen } from '@testing-library/react-native';

import { switchLanguage } from '@/lib/i18n/switchLanguage';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderWithProviders } from '@/test-utils/render';

import { LanguageSheet } from '../LanguageSheet';
import * as analytics from '@/lib/analytics/analytics';

jest.mock('@/lib/i18n/switchLanguage', () => ({
  switchLanguage: jest.fn(() => Promise.resolve('applied')),
}));

const onClose = jest.fn();
const open = (language: 'uz' | 'ar' = 'uz') =>
  renderWithProviders(<LanguageSheet visible onClose={onClose} />, { language });

beforeEach(() => {
  jest.mocked(switchLanguage).mockClear();
  onClose.mockClear();
});

describe('LanguageSheet', () => {
  test('Uzbek → Turkish switches at once (same direction, no restart)', async () => {
    const track = jest.spyOn(analytics, 'track');
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'Türkçe' }));
    expect(switchLanguage).toHaveBeenCalledWith('tr');
    expect(onClose).toHaveBeenCalled();
    expect(track.mock.calls).toEqual([['language_changed', { language: 'tr' }]]);
  });

  test('Uzbek → Arabic asks first; Cancel keeps Uzbek', async () => {
    const track = jest.spyOn(analytics, 'track');
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'العربية' }));
    expect(screen.getByText('Ilova qayta işga tuşadi')).toBeTruthy();
    expect(switchLanguage).not.toHaveBeenCalled();
    expectEveryPressableLabelled(screen);
    await fireEvent.press(screen.getByRole('button', { name: 'Bekor qiliş' }));
    expect(switchLanguage).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  test('Uzbek → Arabic: Continue switches', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'العربية' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Davom etiş' }));
    expect(switchLanguage).toHaveBeenCalledWith('ar');
  });

  test('Arabic → Uzbek asks too, in Arabic', async () => {
    await open('ar');
    await fireEvent.press(screen.getByRole('radio', { name: 'Özbekça' }));
    expect(screen.getByText('سيُعاد تشغيل التطبيق')).toBeTruthy();
    expect(switchLanguage).not.toHaveBeenCalled();
  });
});
