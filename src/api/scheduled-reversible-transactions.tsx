import type { QueryHookOptions } from '@apollo/client';
import { gql, useQuery } from '@apollo/client';

import type {
  PendingTransferTotalsResponse,
  ScheduledReversibleTransactionResponse
} from '@/schemas';

import { mortalityFields } from './extrinsics';

/** Sums of the account's PENDING reversible transfers, in and out. Self-transfers count in both. */
export const GET_PENDING_TRANSFER_TOTALS = gql`
  query GetPendingTransferTotals($id: String!) {
    inbound: scheduled_reversible_transfer_aggregate(
      where: { to_id: { _eq: $id }, status: { _eq: "PENDING" } }
    ) {
      aggregate {
        sum {
          amount
        }
      }
    }
    outbound: scheduled_reversible_transfer_aggregate(
      where: { from_id: { _eq: $id }, status: { _eq: "PENDING" } }
    ) {
      aggregate {
        sum {
          amount
        }
      }
    }
  }
`;

export const scheduledReversibleTransactions = {
  getByTxId: (networkName: string) => {
    const QUERY = gql`
      query GetScheduledReversibleTransactionByTxId($tx_id: String!) {
        scheduledReversibleTransactions: scheduled_reversible_transfer(
          where: { tx_id: { _eq: $tx_id } }
        ) {
          extrinsic {
            id
            pallet
            call
            ${mortalityFields(networkName)}
          }
          amount
          timestamp
          scheduled_at
          tx_id
          fee
          block {
            height
          }
          from {
            id
          }
          to {
            id
          }
        }
      }
    `;

    return {
      useQuery: (
        tx_id: string,
        config?: QueryHookOptions<ScheduledReversibleTransactionResponse>
      ) =>
        useQuery<ScheduledReversibleTransactionResponse>(QUERY, {
          ...config,
          variables: {
            tx_id
          }
        })
    };
  },
  getPendingTotals: () => ({
    useQuery: (
      id: string,
      config?: QueryHookOptions<PendingTransferTotalsResponse>
    ) =>
      useQuery<PendingTransferTotalsResponse>(GET_PENDING_TRANSFER_TOTALS, {
        ...config,
        variables: { id }
      })
  })
};
