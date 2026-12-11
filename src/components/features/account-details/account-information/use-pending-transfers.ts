import { scheduledReversibleTransactions } from '@/api/scheduled-reversible-transactions';
import { useNetwork } from '@/components/common/network-provider/network-provider';
import { hasPendingTransferStatus } from '@/components/common/network-provider/networks';
import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';

const pendingTotals = scheduledReversibleTransactions.getPendingTotals();

export interface PendingTransfers {
  /** False on networks whose indexer has no transfer status; nothing is fetched there. */
  supported: boolean;
  inbound?: bigint;
  outbound?: bigint;
  error?: Error;
}

/** Sums of the account's PENDING reversible transfers, refreshed every DATA_POOL_INTERVAL. */
export const usePendingTransfers = (accountId: string): PendingTransfers => {
  const { networkName } = useNetwork();
  const supported = hasPendingTransferStatus(networkName);
  const { data, error } = pendingTotals.useQuery(accountId, {
    skip: !supported,
    pollInterval: DATA_POOL_INTERVAL
  });

  if (!supported) return { supported };
  if (error) return { supported, error };
  if (!data) return { supported };
  return {
    supported,
    // An empty set sums to null: nothing is pending.
    inbound: BigInt(data.inbound.aggregate.sum.amount ?? 0),
    outbound: BigInt(data.outbound.aggregate.sum.amount ?? 0)
  };
};
