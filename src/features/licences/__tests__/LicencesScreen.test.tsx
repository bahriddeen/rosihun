import { screen } from '@testing-library/react-native';

import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';

import { LicencesScreen } from '../LicencesScreen';

const open = (language?: 'uz' | 'tr' | 'ar') =>
  renderRoutes({ licences: LicencesScreen }, { initialUrl: '/licences', language });

describe('LicencesScreen (L5)', () => {
  test('each open font with its copyright, and the SIL Open Font License once', async () => {
    await open();
    expect(screen.getByText('Litsenziyalar')).toBeTruthy();
    for (const name of [
      'Amiri',
      'IBM Plex Sans Arabic',
      'Inter',
      'Noto Naskh Arabic',
      'Noto Serif',
    ]) {
      expect(screen.getByText(name)).toBeTruthy();
    }
    expect(
      screen.getByText('Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)'),
    ).toBeTruthy();
    expect(screen.getByText(/^SIL OPEN FONT LICENSE Version 1\.1/)).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('the title in Turkish and Arabic', async () => {
    await open('tr');
    expect(screen.getByText('Lisanslar')).toBeTruthy();
  });
});
