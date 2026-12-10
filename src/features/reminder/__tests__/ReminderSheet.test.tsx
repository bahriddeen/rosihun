import { act, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { i18n } from '@/lib/i18n';
import { useSettings } from '@/stores/settings';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';
import { renderRoutes } from '@/test-utils/router';

import { askPermission, notificationsAllowed, syncReminder } from '../reminder';
import { useReminderSync } from '../useReminderSync';
import * as analytics from '@/lib/analytics/analytics';

jest.mock('../reminder', () => ({
  ...jest.requireActual<object>('../reminder'),
  askPermission: jest.fn(),
  notificationsAllowed: jest.fn(),
  syncReminder: jest.fn(() => Promise.resolve()),
}));

const db = fixtureContentDb();
afterAll(() => db.close());
const routes = { profile: ProfileScreen };
const open = (language: 'uz' | 'tr' | 'ar' = 'uz') =>
  renderRoutes(routes, { db, initialUrl: '/profile', language });

beforeEach(() => {
  clearContentQueryCache();
  useSettings.setState({ reminder: null });
  jest.mocked(askPermission).mockResolvedValue('granted');
  jest.mocked(notificationsAllowed).mockResolvedValue(true);
  jest.mocked(syncReminder).mockClear();
});

describe('the daily reminder row and sheet', () => {
  test('off by default; the sheet offers Off and every hour from 05:00 to 23:00', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kunlik eslatma, Öçiq' }));
    expect(screen.getByRole('radio', { name: 'Öçiq' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '05:00' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '23:00' })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(20);
    expectEveryPressableLabelled(screen);
  });

  test('a time with notifications allowed is saved and shown', async () => {
    const track = jest.spyOn(analytics, 'track');
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kunlik eslatma, Öçiq' }));
    await fireEvent.press(screen.getByRole('radio', { name: '20:00' }));
    expect(askPermission).toHaveBeenCalledTimes(1);
    expect(useSettings.getState().reminder).toEqual({ hour: 20, minute: 0 });
    expect(track.mock.calls).toEqual([['reminder_set', { hour: 20 }]]);
    expect(await screen.findByRole('button', { name: 'Kunlik eslatma, 20:00' })).toBeTruthy();
  });

  test('notifications refused: says so, keeps the reminder off, offers the phone’s settings', async () => {
    jest.mocked(askPermission).mockResolvedValue('denied');
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kunlik eslatma, Öçiq' }));
    await fireEvent.press(screen.getByRole('radio', { name: '20:00' }));
    expect(await screen.findByText('Bildirişnomalar öçirilgan')).toBeTruthy();
    expect(useSettings.getState().reminder).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sozlamalarni oçiş' }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    expectEveryPressableLabelled(screen);
  });

  test('a reminder the phone blocks later is shown as blocked, not as a time', async () => {
    useSettings.setState({ reminder: { hour: 20, minute: 0 } });
    jest.mocked(notificationsAllowed).mockResolvedValue(false);
    await open();
    expect(await screen.findByRole('button', { name: 'Kunlik eslatma, Bloklangan' })).toBeTruthy();
  });

  test('Off clears the reminder', async () => {
    useSettings.setState({ reminder: { hour: 7, minute: 0 } });
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Kunlik eslatma, 07:00' }));
    const track = jest.spyOn(analytics, 'track');
    await fireEvent.press(screen.getByRole('radio', { name: 'Öçiq' }));
    expect(useSettings.getState().reminder).toBeNull();
    expect(track.mock.calls).toEqual([['reminder_off', {}]]);
  });

  test('Turkish and Arabic', async () => {
    await open('tr');
    expect(await screen.findByRole('button', { name: 'Günlük hatırlatma, Kapalı' })).toBeTruthy();
    await screen.unmount();
    await open('ar');
    expect(await screen.findByRole('button', { name: 'تذكير يومي, متوقف' })).toBeTruthy();
  });
});

describe('useReminderSync', () => {
  function Sync() {
    useReminderSync();
    return null;
  }

  test('schedules in the app’s language, and again when the time or the language changes', async () => {
    useSettings.setState({ reminder: { hour: 20, minute: 0 } });
    await renderWithProviders(<Sync />, { language: 'uz' });
    expect(syncReminder).toHaveBeenLastCalledWith(
      { hour: 20, minute: 0 },
      expect.objectContaining({ body: 'Bugungi darsingizni unutmang' }),
    );
    await act(async () => useSettings.setState({ reminder: { hour: 7, minute: 0 } }));
    expect(syncReminder).toHaveBeenLastCalledWith(
      { hour: 7, minute: 0 },
      expect.objectContaining({ body: 'Bugungi darsingizni unutmang' }),
    );
    await act(async () => {
      await i18n.changeLanguage('tr');
    });
    expect(syncReminder).toHaveBeenLastCalledWith(
      { hour: 7, minute: 0 },
      expect.objectContaining({ body: 'Bugünkü dersini unutma' }),
    );
    expect(syncReminder).toHaveBeenCalledTimes(3);
  });
});
