import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { reportError } from '@/lib/reportError';

import { ContentDbContext } from '../ContentDbContext';
import type { ContentDb } from '../queries';
import { clearContentQueryCache, useContentQuery } from '../useContentQuery';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

const db: ContentDb = {
  getAllAsync: () => Promise.resolve([]),
  getFirstAsync: () => Promise.resolve(null),
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <ContentDbContext.Provider value={db}>{children}</ContentDbContext.Provider>
);

describe('useContentQuery', () => {
  beforeEach(() => {
    clearContentQueryCache();
    jest.mocked(reportError).mockClear();
  });

  test('loading, then ready with the data', async () => {
    const { result } = await renderHook(() => useContentQuery('books', () => Promise.resolve(['quduri'])), { wrapper });
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: ['quduri'] }));
  });

  test('starts in the loading state', async () => {
    let resolve: (value: number) => void = () => undefined;
    const pending = new Promise<number>((r) => {
      resolve = r;
    });
    const { result } = await renderHook(() => useContentQuery('slow', () => pending), { wrapper });
    expect(result.current.status).toBe('loading');
    resolve(1);
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  test('a second screen asking for the same data gets it at once (cached for the session)', async () => {
    const load = jest.fn(() => Promise.resolve(42));
    const first = await renderHook(() => useContentQuery('answer', load), { wrapper });
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    const second = await renderHook(() => useContentQuery('answer', load), { wrapper });
    expect(second.result.current).toEqual({ status: 'ready', data: 42 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  test('an error is reported once, not cached, and retry loads again', async () => {
    const load = jest
      .fn<Promise<string>, [ContentDb]>()
      .mockRejectedValueOnce(new Error('disk'))
      .mockResolvedValue('ok');
    const { result } = await renderHook(() => useContentQuery('flaky', load), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'content.query');
    const state = result.current;
    if (state.status !== 'error') throw new Error('expected the error state');
    state.retry();
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 'ok' }));
    expect(reportError).toHaveBeenCalledTimes(1);
  });
});
