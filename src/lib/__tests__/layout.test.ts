import { layoutFor } from '../layout';

describe('layoutFor', () => {
  test('a phone held upright', () => {
    expect(layoutFor(390, 844)).toEqual({ kind: 'phone', wide: false, compactHeight: false });
  });

  test('a phone on its side gets the rail, compact (short screen)', () => {
    expect(layoutFor(844, 390)).toEqual({ kind: 'tablet', wide: false, compactHeight: true });
  });

  test('a tablet in landscape is wide', () => {
    expect(layoutFor(1194, 834)).toEqual({ kind: 'tablet', wide: true, compactHeight: false });
  });

  test('a tablet upright is a tablet, not wide', () => {
    expect(layoutFor(834, 1194)).toEqual({ kind: 'tablet', wide: false, compactHeight: false });
  });
});
