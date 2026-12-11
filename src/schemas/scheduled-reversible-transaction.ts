import type * as gql from '../__generated__/graphql';

export interface ScheduledReversibleTransaction
  extends Omit<
    gql.Scheduled_Reversible_Transfer,
    'id' | 'block' | 'event' | 'from' | 'to'
  > {
  block: Pick<gql.Block, 'height'>;
  from: Pick<gql.Account, 'id'>;
  to: Pick<gql.Account, 'id'>;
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
