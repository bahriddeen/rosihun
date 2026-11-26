import { localizeMoney } from '../currency';

describe('localizeMoney', () => {
  it('names the money söm in Uzbek, TL in Turkish and dirham in Arabic', () => {
    expect(localizeMoney('nisobga yetgan 60 000 TL bor', 'uz')).toBe('nisobga yetgan 60 000 söm bor');
    expect(localizeMoney('60.000 TL değerinde', 'tr')).toBe('60.000 TL değerinde');
    expect(localizeMoney('قيمتها ٦٠٬٠٠٠ ليرة.', 'ar')).toBe('قيمتها ٦٠٬٠٠٠ درهم.');
  });

  it('only changes the money word itself', () => {
    expect(localizeMoney('TLX ATL', 'uz')).toBe('TLX ATL');
  });
});
