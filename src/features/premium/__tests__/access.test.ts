import type { Access } from '@/content/schema/access';

import {
  ALL_ACCESS_ITEMS,
  type AccessItem,
  canAccess,
  paywallHref,
  parseAccessItem,
} from '../access';

const ACCESS: Access = {
  books: { quduri: 'free', jawhara: 'premium', lubab: 'premium' },
  testVolumes: { '1': 'free', '2': 'premium', '3': 'premium', '4': 'premium' },
  fiqh: { zakat: 'free', najasat: 'premium', fasting: 'premium' },
};

describe('canAccess', () => {
  test('free items are open to everyone', () => {
    expect(canAccess(ACCESS, { kind: 'book', id: 'quduri' }, false)).toBe(true);
    expect(canAccess(ACCESS, { kind: 'volume', volume: 1 }, false)).toBe(true);
    expect(canAccess(ACCESS, { kind: 'fiqh', chapter: 'zakat' }, false)).toBe(true);
  });

  test('Premium items need Premium', () => {
    expect(canAccess(ACCESS, { kind: 'book', id: 'jawhara' }, false)).toBe(false);
    expect(canAccess(ACCESS, { kind: 'volume', volume: 3 }, false)).toBe(false);
    expect(canAccess(ACCESS, { kind: 'fiqh', chapter: 'najasat' }, false)).toBe(false);
    expect(canAccess(ACCESS, { kind: 'fiqh', chapter: 'najasat' }, true)).toBe(true);
  });
});

describe('paywall links', () => {
  test('the paywall link names the item', () => {
    expect(paywallHref({ kind: 'book', id: 'jawhara' })).toBe('/paywall?item=book:jawhara');
    expect(paywallHref({ kind: 'volume', volume: 2 })).toBe('/paywall?item=volume:2');
    expect(paywallHref({ kind: 'fiqh', chapter: 'najasat' })).toBe('/paywall?item=fiqh:najasat');
  });

  test('every locked entry routes to the paywall and back (all 10 items)', () => {
    expect(ALL_ACCESS_ITEMS).toHaveLength(10);
    for (const item of ALL_ACCESS_ITEMS) {
      const param = paywallHref(item).split('item=')[1];
      expect(parseAccessItem(param)).toEqual<AccessItem>(item);
    }
  });

  test('anything unknown is not an item', () => {
    for (const bad of [
      undefined,
      '',
      'book',
      'book:hidaya',
      'volume:5',
      'volume:1.5',
      'fiqh:salat',
      'x:y',
      ['book:quduri'],
      42,
    ]) {
      expect(parseAccessItem(bad)).toBeNull();
    }
  });
});
