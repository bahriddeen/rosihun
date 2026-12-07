import { I18nManager } from 'react-native';

import { physicalLeft, toolbarPosition } from '../toolbarPosition';

const viewport = { width: 390, height: 700 };
const size = { width: 260, height: 46 };

test('8 pt above the selection, centred on it', () => {
  expect(toolbarPosition({ x: 100, y: 300, width: 120, height: 30 }, viewport, size)).toEqual({
    left: 30,
    top: 246,
  });
});

test('below the selection when there is no room above it, clear of the selection handles', () => {
  // Android draws the selection handles under the text (about 23 pt): the toolbar leaves 28 pt.
  expect(toolbarPosition({ x: 100, y: 20, width: 120, height: 30 }, viewport, size)).toEqual({
    left: 30,
    top: 78,
  });
});

test('kept 8 pt from the start and end edges', () => {
  expect(toolbarPosition({ x: 0, y: 300, width: 40, height: 30 }, viewport, size).left).toBe(8);
  expect(toolbarPosition({ x: 360, y: 300, width: 30, height: 30 }, viewport, size).left).toBe(122);
});

test('a selection taller than the screen keeps the toolbar on screen', () => {
  expect(toolbarPosition({ x: 20, y: -400, width: 300, height: 1500 }, viewport, size).top).toBe(
    646,
  );
});

describe('physicalLeft', () => {
  test('left to right: the left edge as is', () => {
    const rtl = jest.replaceProperty(I18nManager, 'isRTL', false);
    try {
      expect(physicalLeft(30)).toEqual({ left: 30 });
    } finally {
      rtl.restore();
    }
  });

  test('right to left (Arabic UI): React Native swaps left and right, so the value goes in `right`', () => {
    const rtl = jest.replaceProperty(I18nManager, 'isRTL', true);
    try {
      expect(physicalLeft(30)).toEqual({ right: 30 });
    } finally {
      rtl.restore();
    }
  });
});
