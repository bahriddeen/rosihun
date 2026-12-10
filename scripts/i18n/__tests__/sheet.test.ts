import { buildSheet } from '../sheet';

test('one table per group, nested keys flattened, a missing text shown as —', () => {
  const uz = {
    common: { back: 'Orqaga', close: 'Yopiş' },
    practice: { score: { of: '{{n}} / {{m}}' } },
  };
  const tr = {
    common: { back: 'Geri', close: 'Kapat' },
    practice: { score: { of: '{{n}} / {{m}}' } },
  };
  const ar = { common: { back: 'رجوع' }, practice: { score: { of: '\u2068{{n}} / {{m}}\u2069' } } };
  expect(buildSheet(uz, tr, ar)).toContain(
    [
      '## common',
      '',
      '| Key | Özbekça | Türkçe | العربية |',
      '|---|---|---|---|',
      '| back | Orqaga | Geri | رجوع |',
      '| close | Yopiş | Kapat | — |',
      '',
      '## practice',
      '',
      '| Key | Özbekça | Türkçe | العربية |',
      '|---|---|---|---|',
      '| score.of | {{n}} / {{m}} | {{n}} / {{m}} | ⟦{{n}} / {{m}}⟧ |',
    ].join('\n'),
  );
});

test('a | or a line break in a text does not break the table', () => {
  const sheet = buildSheet({ a: { b: 'x | y\nz' } }, { a: { b: 'x' } }, { a: { b: 'x' } });
  expect(sheet).toContain('| b | x \\| y<br>z | x | x |');
});
