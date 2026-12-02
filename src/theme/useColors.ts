import { colorsFor, type ColorToken } from './tokens';
import { useResolvedColorScheme } from './useResolvedColorScheme';

/** Raw colour values of the active scheme, for things that can't take a class (SVG strokes, Switch). */
export function useColors(): Record<ColorToken, string> {
  return colorsFor(useResolvedColorScheme());
}
