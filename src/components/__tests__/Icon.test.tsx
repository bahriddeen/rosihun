import { render, screen } from '@testing-library/react-native';
import { I18nManager, StyleSheet } from 'react-native';

import { Icon } from '../Icon';
import { ICONS } from '../icons';

type JsonNode = {
  type: string;
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
};

/** Every `d` attribute in the rendered tree (react-native-svg passes it to its native path view). */
function pathData(node: JsonNode | JsonNode[] | null): string[] {
  if (node === null) return [];
  if (Array.isArray(node)) return node.flatMap(pathData);
  const own = typeof node.props.d === 'string' ? [node.props.d] : [];
  const children = (node.children ?? []).filter((c): c is JsonNode => typeof c !== 'string');
  return [...own, ...children.flatMap(pathData)];
}

function transformOf(testID: string): unknown {
  return StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style)
    ?.transform;
}

describe('Icon', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('draws the design path of the named icon', async () => {
    await render(<Icon name="chevron-end" />);
    expect(pathData(screen.toJSON() as JsonNode)).toContain(ICONS['chevron-end'].d);
  });

  test('is hidden from screen readers (the button around it carries the label)', async () => {
    await render(<Icon name="search" testID="icon" />);
    expect(screen.getByTestId('icon', { includeHiddenElements: true }).props.accessible).toBe(
      false,
    );
    expect(screen.queryByTestId('icon')).toBeNull();
  });

  test('mirrors directional icons in RTL only', async () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await render(
      <>
        <Icon name="chevron-end" testID="chevron" />
        <Icon name="check" testID="check" />
      </>,
    );
    expect(transformOf('chevron')).toEqual([{ scaleX: -1 }]);
    expect(transformOf('check')).toBeUndefined();
  });

  test('does not mirror anything in left-to-right layouts', async () => {
    jest.replaceProperty(I18nManager, 'isRTL', false);
    await render(<Icon name="chevron-end" testID="chevron" />);
    expect(transformOf('chevron')).toBeUndefined();
  });

  test('every icon has path data', () => {
    for (const [name, icon] of Object.entries(ICONS)) {
      expect({ name, ok: /^M/.test(icon.d) }).toEqual({ name, ok: true });
    }
  });
});
