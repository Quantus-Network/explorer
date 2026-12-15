import type { QueryHookOptions } from '@apollo/client';
import { gql, useQuery } from '@apollo/client';
import { useMemo } from 'react';

import type {
  ChainStatusResponse,
  HomeChainStatsResponse,
  HomeChainStatsVariables,
  SupplyResponse
} from '@/schemas';
import { HOME_STATS_DAY_COUNT } from '@/utils/get-home-stats-day-windows';
import { useGetRecentDateRange } from '@/utils/get-recent-date-range';
import { last24HourActiveAccountsWhere } from '@/utils/last-24-hour-active-accounts';
import {
  last24HourTransferredWhere,
  withExcludedRewardTransfers
} from '@/utils/unified-transaction-filters';

export const GET_HOME_STATS = gql`
  query GetHomeChainStats(
    $last24HourWhere: unified_transaction_bool_exp!
    $last24HourTransferredWhere: unified_transaction_bool_exp!
    $last24HourActiveAccountsWhere: extrinsic_bool_exp!
    $dayLimit: Int!
  ) {
    status: chain_stats_by_pk(id: "global") {
      block_height
      total_accounts
      total_deposit_accounts
      total_immediate_transfers
      total_scheduled_transfers
      total_executed_transfers
      total_cancelled_transfers
      circulating_supply
      max_supply
      total_transferred_amount
    }
    last24Hour: unified_transaction_aggregate(where: $last24HourWhere) {
      aggregate {
        count
      }
    }
    last24HourTransferred: unified_transaction_aggregate(
      where: $last24HourTransferredWhere
    ) {
      aggregate {
        sum {
          amount
        }
      }
    }
    last24HourActiveAccounts: extrinsic_aggregate(
      where: $last24HourActiveAccountsWhere
    ) {
      aggregate {
        count(columns: signer_id, distinct: true)
      }
    }
    dailyStats: daily_chain_stats(order_by: { date: desc }, limit: $dayLimit) {
      id
      date
      blocks_count
      tx_count
      active_accounts
      transferred_amount
    }
  }
`;

export const GET_SUPPLY = gql`
  query GetSupply {
    status: chain_stats_by_pk(id: "global") {
      total_supply
      circulating_supply
    }
  }
`;

export const chainStatus = {
  useGetSupply: (config?: QueryHookOptions<SupplyResponse>) =>
    useQuery<SupplyResponse>(GET_SUPPLY, { ...config }),

  useGetStatus: (config?: QueryHookOptions) => {
    const GET_STATUS = gql`
      query GetStatus {
        status: chain_stats_by_pk(id: "global") {
          block_height
          total_accounts
          total_deposit_accounts
          total_executed_transfers
          total_immediate_transfers
          total_scheduled_transfers
          total_cancelled_transfers
        }
      }
    `;

    return useQuery<ChainStatusResponse>(GET_STATUS, {
      ...config
    });
  },

  useGetHomeStats: (
    config?: Omit<
      QueryHookOptions<HomeChainStatsResponse, HomeChainStatsVariables>,
      'variables'
    >
  ) => {
    const { startDate, endDate } = useGetRecentDateRange();

    const variables = useMemo(
      (): HomeChainStatsVariables => ({
        last24HourWhere: withExcludedRewardTransfers({
          timestamp: { _gte: startDate, _lte: endDate }
        }),
        last24HourTransferredWhere: last24HourTransferredWhere(
          startDate,
          endDate
        ),
        last24HourActiveAccountsWhere: last24HourActiveAccountsWhere(
          startDate,
          endDate
        ),
        // One extra row covers the in-progress UTC day, which the sparkline drops.
        dayLimit: HOME_STATS_DAY_COUNT + 1
      }),
      [endDate, startDate]
    );

    return useQuery<HomeChainStatsResponse, HomeChainStatsVariables>(
      GET_HOME_STATS,
      {
        ...config,
        variables
      }
    );
  }
};
