/** Era of a signed extrinsic, as the indexer stores it. */
export type ExtrinsicMortality =
  | {
      mortality: 'MORTAL';
      mortality_period: number;
      valid_from_block: number;
      valid_to_block: number;
    }
  | {
      mortality: 'IMMORTAL';
      mortality_period: null;
      valid_from_block: null;
      valid_to_block: null;
    };

/** Mortality is null when unsigned, and absent on networks without `hasExtrinsicRaw`. */
export type MaybeExtrinsicMortality = ExtrinsicMortality | { mortality?: null };

export interface ExtrinsicRawResponse {
  /** `raw` is Postgres bytea text: `\x` followed by hex. */
  extrinsic: { raw: string | null } | null;
}
