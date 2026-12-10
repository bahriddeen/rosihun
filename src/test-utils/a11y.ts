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

type Box = { width?: unknown; height?: unknown };
type Slop = number | { top?: number; bottom?: number; left?: number; right?: number } | undefined;

const flatStyle = (style: unknown): Box =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flatStyle))
    : typeof style === 'object' && style !== null
      ? (style as Box)
      : {};

/**
 * Fails, listing them, if a pressable with a fixed size (style width / height, as IconButton and the
 * reader toolbar have) reaches less than 44 × 44 pt with its hitSlop. Sizes set by classes are not seen
 * in Jest (no layout engine).
 */
export function expectTouchTargetsAtLeast44(screen: Queryable): void {
  const small = screen.container
    .queryAll((node) => INTERACTIVE_ROLES.has(roleOf(node)) && typeof node.type === 'string')
    .flatMap((node) => {
      const { width, height } = flatStyle(node.props.style);
      if (typeof width !== 'number' || typeof height !== 'number') return [];
      const slop = node.props.hitSlop as Slop;
      const s =
        typeof slop === 'number'
          ? { top: slop, bottom: slop, left: slop, right: slop }
          : (slop ?? {});
      const reachW = width + (s.left ?? 0) + (s.right ?? 0);
      const reachH = height + (s.top ?? 0) + (s.bottom ?? 0);
      return reachW < 44 || reachH < 44 ? [`${accessibleName(node)}: ${reachW} × ${reachH}`] : [];
    });
  expect(small).toEqual([]);
}
