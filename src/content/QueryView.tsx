import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { StateView } from '@/components/StateView';

import type { QueryState } from './useContentQuery';

export type QueryViewProps<T> = {
  state: QueryState<T>;
  render: (data: T) => ReactNode;
  loadingTitle?: string;
  /** Inside a card or list instead of the whole screen. */
  compact?: boolean;
};

/** Shows the loading and error states of a content query, and the screen once the data is there. */
export function QueryView<T>({ state, render, loadingTitle, compact }: QueryViewProps<T>) {
  const { t } = useTranslation();
  if (state.status === 'loading') return <StateView kind="loading" title={loadingTitle} compact={compact} />;
  if (state.status === 'error') {
    return <StateView kind="error" compact={compact} action={{ label: t('common.retry'), onPress: state.retry }} />;
  }
  return <>{render(state.data)}</>;
}
