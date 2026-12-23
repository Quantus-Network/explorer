import { transformMinerRewardOrderBy } from './miner-rewards';

describe('miner reward orderBy variables', () => {
  it.each([
    'block_height:asc',
    'block_height:desc',
    'block_hash:asc',
    'block_hash:desc'
  ])('does not sort through the block relationship for %s', (literal) => {
    expect(transformMinerRewardOrderBy(literal)).not.toHaveProperty('block');
  });

  it.each([
    ['reward:desc', { reward: 'desc' }],
    ['timestamp:asc', { timestamp: 'asc' }],
    ['miner_id:desc', { miner_id: 'desc' }],
    ['id:asc', { id: 'asc' }]
  ] as const)(
    'keeps the direct %s sort on miner_reward',
    (literal, expected) => {
      expect(transformMinerRewardOrderBy(literal)).toEqual(expected);
    }
  );

  it('omits orderBy when no header sort is selected', () => {
    expect(transformMinerRewardOrderBy('')).toBeUndefined();
    expect(transformMinerRewardOrderBy('block_height')).toBeUndefined();
  });
});
