/**
 * Applies the Uzbek letter conversion to every localized field (`{ uz, tr, ar }`) of a content record,
 * however deeply nested, so build steps don't have to list each field by hand.
 */

type LocalizedLike = { uz: unknown; tr: unknown; ar: unknown };

function isLocalized(value: object): value is LocalizedLike {
  const keys = Object.keys(value);
  return keys.length === 3 && 'uz' in value && 'tr' in value && 'ar' in value;
}

function convertUz(uz: unknown, convert: (text: string) => string): unknown {
  if (typeof uz === 'string') return convert(uz);
  if (Array.isArray(uz)) return uz.map((item) => (typeof item === 'string' ? convert(item) : item));
  return uz;
}

export function convertUzbekFields<T>(value: T, convert: (text: string) => string): T {
  if (Array.isArray(value))
    return value.map((item: unknown) => convertUzbekFields(item, convert)) as T;
  if (value === null || typeof value !== 'object') return value;
  if (isLocalized(value)) return { ...value, uz: convertUz(value.uz, convert) } as T;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      convertUzbekFields(inner as unknown, convert),
    ]),
  ) as T;
}
