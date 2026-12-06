import { selectionMenuProps } from '../selectionMenu';

describe('selectionMenuProps', () => {
  test('Android: an empty custom menu replaces the system Copy / Select all bar', () => {
    expect(selectionMenuProps('android')).toEqual({ menuItems: [] });
  });

  test('iOS: no custom items and every system item suppressed', () => {
    const props = selectionMenuProps('ios');
    expect(props.menuItems).toEqual([]);
    for (const item of ['copy', 'lookup', 'share', 'translate', 'selectAll'] as const)
      expect(props.suppressMenuItems).toContain(item);
  });
});
