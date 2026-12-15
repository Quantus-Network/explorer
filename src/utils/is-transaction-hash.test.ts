import { isTransactionHash } from './is-transaction-hash';

const HEX_64 = 'ab'.repeat(32);

describe('isTransactionHash', () => {
  it.each([
    ['lowercase', `0x${HEX_64}`],
    ['uppercase', `0x${HEX_64.toUpperCase()}`],
    ['mixed case', `0x${'aB'.repeat(32)}`]
  ])('accepts a 0x-prefixed 64 hex character hash (%s)', (_, value) => {
    expect(isTransactionHash(value)).toBe(true);
  });

  it.each([
    ['no 0x prefix', HEX_64],
    ['63 hex characters', `0x${HEX_64.slice(1)}`],
    ['65 hex characters', `0x${HEX_64}a`],
    ['a non-hex character', `0x${HEX_64.slice(1)}g`],
    ['the indexer suffixed extrinsic id', `0x${HEX_64}-5`],
    ['a squid event id', '0000012345-000003'],
    ['an empty string', '']
  ])('rejects %s', (_, value) => {
    expect(isTransactionHash(value)).toBe(false);
  });
});
