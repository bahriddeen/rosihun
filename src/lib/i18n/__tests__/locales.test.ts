import ar from '../locales/ar.json';
import tr from '../locales/tr.json';
import uz from '../locales/uz.json';

type Tree = { [key: string]: string | Tree };

/** Every leaf key as a dotted path, e.g. "tabs.home". */
function keyPaths(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keyPaths(value, `${prefix}${key}.`),
  );
}

function leafValues(tree: Tree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === 'string' ? [value] : leafValues(value),
  );
}

describe('UI translations', () => {
  test('every language has exactly the same keys', () => {
    const uzKeys = keyPaths(uz).sort();
    expect(keyPaths(tr).sort()).toEqual(uzKeys);
    expect(keyPaths(ar).sort()).toEqual(uzKeys);
  });

  test('no translation is empty', () => {
    for (const locale of [uz, tr, ar]) {
      for (const value of leafValues(locale)) {
        expect(value.trim()).not.toBe('');
      }
    }
  });

  test('Arabic keeps "1 / 13" in reading order: two numbers around a slash are isolated', () => {
    const fractions = leafValues(ar).filter((value) => /\}\}\s*\/\s*\{\{/.test(value));
    expect(fractions.length).toBeGreaterThan(0);
    for (const value of fractions)
      expect(value).toMatch(/\u2068\{\{\w+\}\}\s*\/\s*\{\{\w+\}\}\u2069/);
  });

  test('tab labels match the design', () => {
    expect(uz.tabs.home).toBe('Boş sahifa');
    expect(uz.tabs.resources).toBe('Manbalar');
    expect(ar.tabs.profile).toBe('الإعدادات');
  });

  test('Uzbek uses the new letters (ö ğ ş ç), not the old spellings', () => {
    for (const value of leafValues(uz)) {
      // {{placeholders}} are code names, not Uzbek text.
      expect(value.replace(/\{\{[^}]*\}\}/g, '')).not.toMatch(/[oOgG][ʻ‘'`]|sh|ch/);
    }
  });
});
