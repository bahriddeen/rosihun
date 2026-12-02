import { useWindowDimensions } from 'react-native';

export type Layout = {
  /** 'tablet' from 768 pt wide: the side rail instead of the bottom tab bar, two panes where the design has them. */
  kind: 'phone' | 'tablet';
  /** From 1024 pt wide (tablet landscape): wider side panels. */
  wide: boolean;
  /** Under 560 pt tall (a phone on its side): the rail drops its logo and Premium button. */
  compactHeight: boolean;
};

export const TABLET_MIN_WIDTH = 768;
export const WIDE_MIN_WIDTH = 1024;
export const COMPACT_MAX_HEIGHT = 560;

export function layoutFor(width: number, height: number): Layout {
  return {
    kind: width >= TABLET_MIN_WIDTH ? 'tablet' : 'phone',
    wide: width >= WIDE_MIN_WIDTH,
    compactHeight: height < COMPACT_MAX_HEIGHT,
  };
}

/** The layout for the current window size; updates on rotation and split screen. */
export function useLayout(): Layout {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}
