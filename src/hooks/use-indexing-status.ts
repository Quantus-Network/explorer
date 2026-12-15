import * as React from 'react';

import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';
import { isTransactionHash } from '@/utils/is-transaction-hash';

export type IndexingStatus = 'loading' | 'found' | 'pending' | 'not-found';

export interface UseIndexingStatusArgs {
  id: string;
  loading: boolean;
  found: boolean;
  startPolling: (pollInterval: number) => void;
  stopPolling: () => void;
}

/**
 * Status of a transaction lookup on the indexer. A well-formed hash the
 * indexer lacks is `pending` (it may be submitted but not indexed yet) and is
 * polled until it appears; any other missing id is `not-found`.
 */
export function useIndexingStatus({
  id,
  loading,
  found,
  startPolling,
  stopPolling
}: UseIndexingStatusArgs): IndexingStatus {
  let status: IndexingStatus;
  if (loading) status = 'loading';
  else if (found) status = 'found';
  else if (isTransactionHash(id)) status = 'pending';
  else status = 'not-found';

  const isPending = status === 'pending';

  // Keyed on id too: changing a query's variables can reset its poll interval
  // (the wormhole query passes pollInterval: 0), and a cached pending result
  // for the new id never passes through loading to restart it.
  React.useEffect(() => {
    if (!isPending) return;

    startPolling(DATA_POOL_INTERVAL);
    return () => stopPolling();
  }, [id, isPending, startPolling, stopPolling]);

  return status;
}
