import { READER_PAGE_HTML } from '../readerPage.generated';

test('the reader page may load only its own fonts, and may send or read nothing (S7)', () => {
  const policy = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(
    READER_PAGE_HTML,
  );
  expect(policy?.[1]).toBe(
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src file:; base-uri 'none'; form-action 'none'",
  );
});
