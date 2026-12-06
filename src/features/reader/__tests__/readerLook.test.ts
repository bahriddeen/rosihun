import { DEFAULT_READING } from '@/stores/settings';
import { colorsFor } from '@/theme/tokens';
import { READER_THEMES } from '@/theme/reader';

import { readerLook } from '../readerLook';

const PHONE = { kind: 'phone', wide: false } as const;

test('the default reading settings on a phone with the app in light mode', () => {
  expect(readerLook(DEFAULT_READING, 'light', PHONE)).toEqual({
    theme: 'light',
    colors: READER_THEMES.light,
    accent: colorsFor('light').accentInk,
    arabicFont: 'uthman',
    latinFont: 'notoSerif',
    fontSize: 20,
    lineHeight: 1.9,
    harakat: true,
    side: 24,
  });
});

test('follows the app into dark mode until a page colour is chosen', () => {
  expect(readerLook(DEFAULT_READING, 'dark', PHONE).theme).toBe('dark');
  expect(readerLook(DEFAULT_READING, 'dark', PHONE).accent).toBe(colorsFor('dark').accentInk);
  const sepia = readerLook({ ...DEFAULT_READING, theme: 'sepia' }, 'dark', PHONE);
  expect(sepia.theme).toBe('sepia');
  expect(sepia.colors).toBe(READER_THEMES.sepia);
  expect(sepia.accent).toBe(colorsFor('light').accentInk);
});

test('size and spacing steps become px and a line-height factor', () => {
  const look = readerLook(
    { ...DEFAULT_READING, size: 4, spacing: 2, harakat: false },
    'light',
    PHONE,
  );
  expect(look).toMatchObject({ fontSize: 28, lineHeight: 2.0, harakat: false });
});

test('side margins: 24 on phones, 40 on tablets, 56 on wide tablets', () => {
  expect(readerLook(DEFAULT_READING, 'light', { kind: 'tablet', wide: false }).side).toBe(40);
  expect(readerLook(DEFAULT_READING, 'light', { kind: 'tablet', wide: true }).side).toBe(56);
});
