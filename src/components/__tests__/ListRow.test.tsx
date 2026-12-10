import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { ListRow } from '../ListRow';

const row = (
  <ListRow title="Instagram" value="@irshodmadrasasi" icon="instagram" onPress={() => {}} />
);

test('the value sits beside the title at normal text size', async () => {
  await renderWithProviders(row);
  expect(screen.getByText('@irshodmadrasasi').parent).not.toBe(
    screen.getByText('Instagram').parent,
  );
});

test('with very large text the value moves under the title, so neither is squeezed', async () => {
  await renderWithProviders(row, { fontScale: 2 });
  const value = screen.getByText('@irshodmadrasasi');
  expect(value.parent).toBe(screen.getByText('Instagram').parent);
  expect(value.props.numberOfLines).toBeUndefined();
});
