import { render, screen } from '@testing-library/react-native';

import { LogoMark, Wordmark } from '../Logo';

type JsonNode = {
  type: string;
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
};

function pathData(node: JsonNode | JsonNode[] | null): string[] {
  if (node === null) return [];
  if (Array.isArray(node)) return node.flatMap(pathData);
  const own = typeof node.props.d === 'string' ? [node.props.d] : [];
  const children = (node.children ?? []).filter((c): c is JsonNode => typeof c !== 'string');
  return [...own, ...children.flatMap(pathData)];
}

describe('Logo', () => {
  test('the mark is the design three-part drawing', async () => {
    await render(<LogoMark size={36} />);
    expect(pathData(screen.toJSON() as JsonNode)).toHaveLength(3);
  });

  test.each(['latin', 'arabic'] as const)(
    'the %s wordmark is a drawing, not text',
    async (script) => {
      await render(<Wordmark script={script} height={20} />);
      const paths = pathData(screen.toJSON() as JsonNode);
      expect(paths).toHaveLength(1);
      expect(paths[0]?.length).toBeGreaterThan(200);
    },
  );

  test('the wordmark is read out as the app name', async () => {
    await render(<Wordmark script="latin" height={20} />);
    expect(screen.getByLabelText('Rosihun')).toBeTruthy();
  });
});
