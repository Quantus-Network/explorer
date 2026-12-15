import { useMemo } from 'react';

import useApiClient from '@/api';
import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';
import type { CirculationSupplyState } from '@/utils/circulation-share';

/** Total and circulating supply, polled like account balances. */
export function useCirculationSupply(): CirculationSupplyState {
  const api = useApiClient();
  const { data, loading, error } = api.chainStatus.useGetSupply({
    pollInterval: DATA_POOL_INTERVAL
  });
  const status = data?.status;

  return useMemo((): CirculationSupplyState => {
    if (error) return { loading: false, error };
    if (loading && !data) return { loading: true };
    if (!status) {
      return {
        loading: false,
        error: new Error('Chain supply is not indexed yet')
      };
    }
    return {
      loading: false,
      supply: {
        total: BigInt(status.total_supply),
        circulating: BigInt(status.circulating_supply)
      }
    };
  }, [data, error, loading, status]);
}
