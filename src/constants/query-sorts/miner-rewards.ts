import type { SortDirection } from '@/types/query';

export interface MinerRewardSorts {
  id?: SortDirection;
  timestamp?: SortDirection;
  reward?: SortDirection;
  miner_id?: SortDirection;
}

export const MINER_REWARD_SORTS_LITERALS = [
  'id:desc',
  'timestamp:desc',
  'reward:desc',
  'miner_id:desc',
  'id:asc',
  'timestamp:asc',
  'reward:asc',
  'miner_id:asc'
];

export const transformMinerRewardOrderBy = (
  orderBy: string
): MinerRewardSorts | undefined => {
  const [key, order] = orderBy.split(':');
  if (!key || !order) return undefined;

  return {
    [key]: order as SortDirection
  } as MinerRewardSorts;
};
