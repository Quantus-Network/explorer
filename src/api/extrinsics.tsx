import type { QueryHookOptions } from '@apollo/client';
import { gql, useQuery } from '@apollo/client';

import { hasExtrinsicRaw } from '@/components/common/network-provider/networks';
import type { ExtrinsicRawResponse } from '@/schemas';

const GET_EXTRINSIC_RAW = gql`
  query GetExtrinsicRaw($id: String!) {
    extrinsic: extrinsic_by_pk(id: $id) {
      raw
    }
  }
`;

/** Extrinsic fields to select for the mortality; empty where the indexer lacks them. */
export const mortalityFields = (networkName: string) =>
  hasExtrinsicRaw(networkName)
    ? `
      mortality
      mortality_period
      valid_from_block
      valid_to_block
    `
    : '';

export const extrinsics = {
  getRaw: () => ({
    useQuery: (id: string, config?: QueryHookOptions<ExtrinsicRawResponse>) =>
      useQuery<ExtrinsicRawResponse>(GET_EXTRINSIC_RAW, {
        ...config,
        variables: { id }
      })
  })
};
