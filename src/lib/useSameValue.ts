import { useMemo } from 'react';

/**
 * The value from an earlier render while the new one is equal (same JSON): a list read again from
 * the database keeps its identity, so effects and the reader page see no change. For small values.
 */
export function useSameValue<T>(value: T): T {
  const json = JSON.stringify(value);
  // Only the JSON says when the value changed; the value itself is a new object every time.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => value, [json]);
}
