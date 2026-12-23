import type * as gql from '../__generated__/graphql';
import type { MaybeExtrinsicMortality } from './extrinsic-mortality';
import type { ScheduledReversibleTransaction } from './scheduled-reversible-transaction';

export interface CancelledReversibleTransaction
  extends Omit<
    gql.Cancelled_Reversible_Transfer,
    'id' | 'block' | 'event' | 'extrinsic' | 'cancelledBy' | 'scheduledTransfer'
  > {
  block: Pick<gql.Block, 'height'>;
  cancelledBy: Pick<gql.Account, 'id'>;
  /** Null when no signed extrinsic caused the event. */
  extrinsic:
    | (Pick<gql.Extrinsic, 'id' | 'pallet' | 'call'> & MaybeExtrinsicMortality)
    | null;
  scheduledTransfer: ScheduledReversibleTransaction;
}

export interface CancelledReversibleTransactionResponse {
  cancelledReversibleTransactions: [CancelledReversibleTransaction];
}
