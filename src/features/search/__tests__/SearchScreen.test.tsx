import { fireEvent, screen } from '@testing-library/react-native';

import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { renderRoutes } from '@/test-utils/router';

import { SearchScreen } from '../SearchScreen';

const open = () =>
  renderRoutes({ index: () => null, search: SearchScreen }, { initialUrl: '/search' });

describe('SearchScreen', () => {
  test('a search field that says search comes later; labelled', async () => {
    await open();
    const field = screen.getByLabelText('Qidiriş');
    expect(field.props.editable).toBe(false);
    expect(field.props.placeholder).toBe('Kitob, dars yoki atama');
    expect(screen.getByText('Qidiriş 3-bosqiçda qöşiladi')).toBeTruthy();
    expectEveryPressableLabelled(screen);
  });

  test('Back goes home when there is nothing to go back to', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Orqaga' }));
    expect(screen).toHavePathname('/');
  });
});
