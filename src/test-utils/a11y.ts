/** The parts of a rendered element this check reads (RNTL's TestInstance has them). */
type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] };
type Queryable = { container: { queryAll(predicate: (node: Node) => boolean): Node[] } };

const INTERACTIVE_ROLES = new Set(['button', 'link', 'tab', 'radio', 'switch', 'checkbox']);

const roleOf = (node: Node) => String(node.props.accessibilityRole ?? node.props.role ?? '');

function accessibleName(node: Node): string {
  const label = node.props.accessibilityLabel ?? node.props['aria-label'];
  if (typeof label === 'string' && label.trim()) return label;
  const texts: string[] = [];
  const walk = (n: Node | string) => {
    if (typeof n === 'string') texts.push(n);
    else n.children.forEach(walk);
  };
  walk(node);
  return texts.join('').trim();
}

/** Fails, listing them, if any button, link, tab, radio, switch or checkbox has no accessible name. */
export function expectEveryPressableLabelled(screen: Queryable): void {
  const unnamed = screen.container
    .queryAll((node) => INTERACTIVE_ROLES.has(roleOf(node)) && !accessibleName(node))
    .map((node) => `${roleOf(node)} (testID: ${String(node.props.testID ?? '—')})`);
  expect(unnamed).toEqual([]);
}
