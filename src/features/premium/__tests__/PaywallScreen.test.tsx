import { fireEvent, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { PaywallScreen } from '../PaywallScreen';

jest.mock('expo-linking', () => ({
  ...jest.requireActual<object>('expo-linking'),
  openURL: jest.fn(() => Promise.resolve(true)),
}));

const db = fixtureContentDb();
afterAll(() => db.close());

const open = (url: string) =>
  renderRoutes({ index: () => null, paywall: PaywallScreen }, { db, initialUrl: url });

beforeEach(() => clearContentQueryCache());

describe('PaywallScreen', () => {
  test('for al-Jawhara: names the book, one lifetime plan, Buy not yet possible; labelled', async () => {
    await open('/paywall?item=book:jawhara');
    expect(
      await screen.findByText('«jawhara uz» kitobi va uning testlari Premium tarkibida'),
    ).toBeTruthy();
    expect(screen.getByText('Barça kitob va testlarni oçing')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.getByRole('radio', { name: /Umrbod/ })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Umrbod oçiş' })).toBeDisabled();
    expect(screen.getByText('Xaridlar keyingi versiyada yoqiladi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Privacy opens the public page; Terms is still to come', async () => {
    await open('/paywall?item=book:jawhara');
    await fireEvent.press(await screen.findByRole('link', { name: 'Maxfiylik' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://sites.google.com/view/rosihun');
    expect(screen.getByLabelText('Şartlar, tez orada')).toBeTruthy();
  });

  test('a fiqh chapter', async () => {
    await open('/paywall?item=fiqh:najasat');
    expect(await screen.findByText('«Najosatlar bobi» Premium tarkibida')).toBeTruthy();
  });

  test('a test volume', async () => {
    await open('/paywall?item=volume:2');
    expect(await screen.findByText('2-jild testlari Premium tarkibida')).toBeTruthy();
  });

  test.each(['/paywall', '/paywall?item=book:nope'])(
    '%s: only the general headline',
    async (url) => {
      await open(url);
      expect(await screen.findByText('Barça kitob va testlarni oçing')).toBeTruthy();
      expect(screen.queryByText(/Premium tarkibida/)).toBeNull();
    },
  );

  test('Close goes home when there is nothing to go back to', async () => {
    await open('/paywall');
    await fireEvent.press(await screen.findByRole('button', { name: 'Yopiş' }));
    expect(screen).toHavePathname('/');
  });
});
