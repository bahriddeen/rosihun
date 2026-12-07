import { fireEvent, screen } from '@testing-library/react-native';

import { type NewAttempt, saveAttempt } from '@/db/attempts';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';
import { memoryUserDb } from '@/test-utils/userDb';

import { HistoryScreen } from '../HistoryScreen';

const routes = { history: HistoryScreen, tests: () => null };

const attempt = (overrides: Partial<NewAttempt>): NewAttempt => ({
  kind: 'quduri',
  chapter: null,
  mode: 'practice',
  topicIds: ['quduri-k01'],
  total: 20,
  correct: 16,
  wrong: 3,
  skipped: 1,
  percent: 80,
  timeLimitMs: null,
  timedOut: false,
  startedAt: new Date(2026, 11, 6, 10, 0).getTime(),
  finishedAt: new Date(2026, 11, 6, 10, 9, 24).getTime(),
  ...overrides,
});

describe('HistoryScreen', () => {
  test('past tests, newest first: date, what, mode, score and time', async () => {
    const userDb = await memoryUserDb();
    await saveAttempt(userDb, attempt({}), []);
    await saveAttempt(
      userDb,
      attempt({
        kind: 'fiqh',
        chapter: 'zakat',
        mode: 'exam',
        correct: 7,
        total: 10,
        percent: 70,
        startedAt: new Date(2026, 11, 7, 9, 0).getTime(),
        finishedAt: new Date(2026, 11, 7, 9, 5).getTime(),
      }),
      [],
    );
    await renderRoutes(routes, { userDb, initialUrl: '/history' });
    const rows = await screen.findAllByTestId('history-row');
    expect(rows).toHaveLength(2);
    expect(screen.getByText('Zakot bobi')).toBeTruthy();
    expect(screen.getByText('Muxtasar al-Quduriy')).toBeTruthy();
    expect(screen.getByText('70%')).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(rows[0]!.props.accessibilityLabel).toMatch(/^Zakot bobi, Imtihon, 70%/);
    expect(rows[1]!.props.accessibilityLabel).toMatch(/9:24/);
    expectEveryPressableLabelled(screen);
  });

  test('no tests yet: an empty state leading to Tests', async () => {
    await renderRoutes(routes, { initialUrl: '/history' });
    expect(await screen.findByText('Hali natija yöq')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Test boşlaş' }));
    expect(screen).toHavePathname('/tests');
  });
});
