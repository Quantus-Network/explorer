import type * as gql from '../__generated__/graphql';
import type { MaybeExtrinsicMortality } from './extrinsic-mortality';

export interface ScheduledReversibleTransaction
  extends Omit<
    gql.Scheduled_Reversible_Transfer,
    'id' | 'block' | 'event' | 'extrinsic' | 'from' | 'to'
  > {
  block: Pick<gql.Block, 'height'>;
  from: Pick<gql.Account, 'id'>;
  to: Pick<gql.Account, 'id'>;
  /** Null when no signed extrinsic caused the event. */
  extrinsic:
    | (Pick<gql.Extrinsic, 'id' | 'pallet' | 'call'> & MaybeExtrinsicMortality)
    | null;
}

export interface ScheduledReversibleTransactionResponse {
  scheduledReversibleTransactions: [ScheduledReversibleTransaction];
}

interface PendingSum {
  /** Sum of pending amounts; null when no transfer is pending. */
  aggregate: { sum: { amount: string | null } };
}

export interface PendingTransferTotalsResponse {
  inbound: PendingSum;
  outbound: PendingSum;
}
