import { InlineFetchError } from '@/components/ui/composites/fetch-error/FetchError';
import { Skeleton } from '@/components/ui/skeleton';
import type { CirculationSupplyState } from '@/utils/circulation-share';
import { circulationShare } from '@/utils/circulation-share';

/** Why encrypted accounts show a dash; shown in the field or column tooltip. */
export const CIRCULATION_SHARE_UNMEASURABLE_NOTE =
  'Encrypted and potentially encrypted addresses can hold less than their displayed balance, so their share can’t be measured and shows as —.';

export interface CirculationShareValueProps {
  accountId: string;
  free: string;
  isMultisig: boolean;
  isDepositOnly: boolean | null;
  hasMinedBlocks: boolean;
  supply: CirculationSupplyState;
}

/** An account's share of circulating supply, or why there is none. */
export function CirculationShareValue({
  supply,
  ...account
}: CirculationShareValueProps) {
  if (supply.loading) return <Skeleton className="h-6 w-20" />;

  if (supply.error) {
    return (
      <InlineFetchError error={supply.error} fallbackMessage="Supply failed" />
    );
  }

  if (!supply.supply) {
    return (
      <InlineFetchError>Circulating supply is not available</InlineFetchError>
    );
  }

  const share = circulationShare({ ...account, supply: supply.supply });

  if (share.status === 'share') {
    return <span className="numeric">{share.percent}</span>;
  }

  if (share.status === 'unmeasurable') {
    return <span className="text-muted-text">—</span>;
  }

  return <InlineFetchError>{share.message}</InlineFetchError>;
}
