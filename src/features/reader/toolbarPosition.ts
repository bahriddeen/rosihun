import { isLayoutRTL } from '@/lib/direction';

import type { Rect } from './bridge';

const GAP = 8;
/** Below the selection, room for the selection handles Android draws under the text (about 23 pt). */
const HANDLE_ROOM = 28;

/**
 * Where the selection toolbar goes in the reader's text area (Reader.dc.html): 8 pt above the
 * selection, centred on it; below it, clear of the selection handles, when there is no room above
 * (under the header); always 8 pt
 * inside the edges. `rect` is in the web view's coordinates, so the result is physical left / top.
 */
export function toolbarPosition(
  rect: Rect,
  viewport: { width: number; height: number },
  size: { width: number; height: number },
): { left: number; top: number } {
  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(value, Math.max(min, max)));
  const left = clamp(
    rect.x + rect.width / 2 - size.width / 2,
    GAP,
    viewport.width - size.width - GAP,
  );
  const above = rect.y - GAP - size.height;
  const top = above >= GAP ? above : rect.y + rect.height + HANDLE_ROOM;
  return {
    left: Math.round(left),
    top: Math.round(clamp(top, GAP, viewport.height - size.height - GAP)),
  };
}

/**
 * A physical left edge as a style. In a right-to-left layout React Native swaps `left` and `right`
 * (they mean start and end), so there the value goes in `right`.
 */
export function physicalLeft(left: number): { left: number } | { right: number } {
  return isLayoutRTL() ? { right: left } : { left };
}
