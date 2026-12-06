import { renderHook } from '@testing-library/react-native';

import { useSameValue } from '../useSameValue';

test('keeps the earlier value while the new one is equal, so it is not sent again', async () => {
  const { result, rerender } = await renderHook(
    ({ value }: { value: string[] }) => useSameValue(value),
    {
      initialProps: { value: ['a'] },
    },
  );
  const first = result.current;
  await rerender({ value: ['a'] });
  expect(result.current).toBe(first);
  await rerender({ value: ['a', 'b'] });
  expect(result.current).toEqual(['a', 'b']);
});
