import { fireEvent, screen } from '@testing-library/react-native';

import { clearContentQueryCache } from '@/content/useContentQuery';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderRoutes } from '@/test-utils/router';

import { SearchScreen } from '../SearchScreen';

const db = fixtureContentDb();
afterAll(() => db.close());
beforeEach(() => clearContentQueryCache());

const routes = {
  index: () => null,
  search: SearchScreen,
  'reader/[chapterId]': () => null,
  paywall: () => null,
};
const open = (url = '/search') => renderRoutes(routes, { db, initialUrl: url });
const field = () => screen.getByLabelText('Qidiriş');
const type = (text: string) => fireEvent.changeText(field(), text);

describe('SearchScreen', () => {
  test('the field is ready to type in; until 2 letters it says what it searches', async () => {
    await open();
    expect(field().props.autoFocus).toBe(true);
    expect(field().props.placeholder).toBe('Kitob, dars yoki atama');
    expect(await screen.findByText('Kitob matni, dars va atamalardan qidiring')).toBeTruthy();
    await type('م');
    expect(screen.getByText('Kitob matni, dars va atamalardan qidiring')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('a text hit shows its lesson and the match, and opens the reader there', async () => {
    await open();
    await type('مقدار');
    expect(await screen.findByText('Kitoblarda')).toBeTruthy();
    expect(screen.getByText('مِقْدَارُ')).toBeTruthy();
    expectEveryPressableLabelled(screen);
    await fireEvent.press(screen.getByTestId('search-hit-quduri-k01-p0003'));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
    expect(screen).toHaveSearchParams({
      chapterId: 'quduri-k01-1',
      paragraph: 'quduri-k01-p0003',
      find: 'مقدار',
    });
  });

  test('from a book: that book only, until "All books" is chosen; a locked book opens the paywall', async () => {
    await open('/search?book=quduri');
    expect(
      screen.getByRole('checkbox', { name: 'quduri uz' }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    await type('الطهارة');
    expect(await screen.findByTestId('search-book-quduri')).toBeTruthy();
    expect(screen.queryByTestId('search-book-jawhara')).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Barça kitoblar' }));
    expect(await screen.findByTestId('search-book-jawhara')).toBeTruthy();
    // A locked book shows only the words found, not its text around them (R7).
    expect(screen.getByTestId('search-hit-jawhara-k01-p0001').props.accessibilityLabel).toMatch(
      /^1-dars: …\S+…$/,
    );
    await fireEvent.press(screen.getByTestId('search-hit-jawhara-k01-p0001'));
    expect(screen).toHavePathname('/paywall');
  });

  test('a lesson opens the reader at its first chapter', async () => {
    await open();
    await type('tahorat');
    expect(await screen.findByText('Darslar')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('search-lesson-quduri-k01'));
    expect(screen).toHavePathname('/reader/quduri-k01-1');
  });

  test('a term shows its front and back in place; a locked one opens the paywall', async () => {
    await open();
    await type('old');
    expect(await screen.findByText('Atamalar')).toBeTruthy();
    expect(screen.getByText('zakat: old')).toBeTruthy();
    expect(screen.getAllByText('Orqa').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId('search-term-najasat-flashcard-001'));
    expect(screen).toHavePathname('/paywall');
  });

  test('nothing found says so', async () => {
    await open();
    await type('zzzz');
    expect(await screen.findByText('Heç narsa topilmadi')).toBeTruthy();
  });

  test('a failed search shows the error with Retry', async () => {
    await open();
    const spy = jest.spyOn(db, 'getAllAsync').mockRejectedValueOnce(new Error('disk'));
    await type('مقدار');
    await fireEvent.press(await screen.findByRole('button', { name: 'Qayta urinib köriş' }));
    expect(await screen.findByText('مِقْدَارُ')).toBeTruthy();
    spy.mockRestore();
  });

  test('Back goes home when there is nothing to go back to', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Orqaga' }));
    expect(screen).toHavePathname('/');
  });
});
