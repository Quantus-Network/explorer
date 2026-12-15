/** A 32-byte (H256) hash as wallets report it: `0x` plus 64 hex characters. */
export const isTransactionHash = (value: string): boolean =>
  /^0x[0-9a-f]{64}$/i.test(value);
