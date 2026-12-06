import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { AppText } from '@/components/AppText';
import { reportError } from '@/lib/reportError';
import { renderWithProviders } from '@/test-utils/render';
import { memoryUserDb } from '@/test-utils/userDb';

import { UserDbTooNewError } from '../migrations';
import { openUserDb } from '../userDb';
import { UserDbProvider, useUserDb } from '../UserDbProvider';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));
jest.mock('../userDb', () => ({
  ...jest.requireActual<object>('../userDb'),
  openUserDb: jest.fn(),
}));

function App() {
  useUserDb();
  return <AppText>app</AppText>;
}

const show = (onSettled = jest.fn()) =>
  renderWithProviders(
    <UserDbProvider onSettled={onSettled}>
      <App />
    </UserDbProvider>,
  );

beforeEach(() => {
  jest.mocked(openUserDb).mockReset();
  jest.mocked(reportError).mockClear();
});

describe('UserDbProvider', () => {
  test('opens user.db, then shows the app and settles', async () => {
    jest.mocked(openUserDb).mockResolvedValue(await memoryUserDb());
    const onSettled = jest.fn();
    await show(onSettled);
    expect(await screen.findByText('app')).toBeTruthy();
    expect(onSettled).toHaveBeenCalledWith(true);
  });

  test('an open error shows the error screen; Retry opens it again', async () => {
    jest
      .mocked(openUserDb)
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValueOnce(await memoryUserDb());
    const onSettled = jest.fn();
    await show(onSettled);
    expect(await screen.findByText('Yozuvlaringiz oçilmadi')).toBeTruthy();
    expect(onSettled).toHaveBeenCalledWith(false);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'userDb.open');
    await fireEvent.press(screen.getByRole('button', { name: 'Qayta urinib köriş' }));
    expect(await screen.findByText('app')).toBeTruthy();
  });

  test('a database from a newer app asks for an update, without Retry', async () => {
    jest.mocked(openUserDb).mockRejectedValue(new UserDbTooNewError(2, 1));
    await show();
    expect(await screen.findByText('Ilovani yangilang')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('nothing renders while it opens', async () => {
    jest.mocked(openUserDb).mockReturnValue(new Promise(() => undefined));
    await show();
    await waitFor(() => expect(openUserDb).toHaveBeenCalled());
    expect(screen.queryByText('app')).toBeNull();
  });
});
