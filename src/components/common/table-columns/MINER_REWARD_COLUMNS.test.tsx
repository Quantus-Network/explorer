import {
  ACCOUNT_MINER_REWARD_COLUMNS,
  MINER_REWARD_COLUMNS
} from './MINER_REWARD_COLUMNS';

const sortableById = (columns: typeof MINER_REWARD_COLUMNS) =>
  Object.fromEntries(columns.map((col) => [col.id, col.enableSorting]));

describe.each([
  ['MINER_REWARD_COLUMNS', MINER_REWARD_COLUMNS],
  ['ACCOUNT_MINER_REWARD_COLUMNS', ACCOUNT_MINER_REWARD_COLUMNS]
] as const)('%s sorting', (_name, columns) => {
  it('Block and Hash columns are not sortable', () => {
    const sortable = sortableById(columns);

    expect(sortable.block_height).toBe(false);
    expect(sortable.block_hash).toBe(false);
  });

  it('Reward and Timestamp columns stay sortable', () => {
    const sortable = sortableById(columns);

    expect(sortable.reward).toBe(true);
    expect(sortable.timestamp).toBe(true);
  });
});
