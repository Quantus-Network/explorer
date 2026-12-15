import { KNOWN_ADDRESSES } from '@/constants/known-addresses';

import { accountAddressType } from './classify-account-address';

/** Chain supply at the indexer head, as raw token amounts. */
export interface CirculationSupply {
  total: bigint;
  /** Total supply minus vesting that is still locked. */
  circulating: bigint;
}

/** The supply query as the share display needs it. */
export interface CirculationSupplyState {
  loading: boolean;
  error?: Error;
  supply?: CirculationSupply;
}

export interface CirculationShareInput {
  accountId: string;
  free: string;
  isMultisig: boolean;
  isDepositOnly: boolean | null;
  hasMinedBlocks: boolean;
  supply: CirculationSupply;
}

export type CirculationShare =
  | { status: 'share'; percent: string }
  /** Encrypted balances can overstate holdings, so no share is computed. */
  | { status: 'unmeasurable' }
  | { status: 'error'; message: string };

const PERCENT_DECIMALS = 4;
const PERCENT_SCALE = BigInt(10) ** BigInt(PERCENT_DECIMALS);

/** `amount` as a percent of `whole`, cut (not rounded) to 4 decimals. */
function formatPercent(amount: bigint, whole: bigint): string {
  const units = (amount * BigInt(100) * PERCENT_SCALE) / whole;
  if (units === BigInt(0) && amount > BigInt(0))
    return `<0.${'0'.repeat(PERCENT_DECIMALS - 1)}1%`;

  const integer = units / PERCENT_SCALE;
  const fraction = (units % PERCENT_SCALE)
    .toString()
    .padStart(PERCENT_DECIMALS, '0')
    .replace(/0+$/, '');

  return fraction ? `${integer}.${fraction}%` : `${integer}%`;
}

/**
 * An account's balance as a share of circulating supply. The Vesting Contract
 * counts only what it holds above still-locked vesting, which circulating
 * supply leaves out. A share that cannot be right is an error, not a number.
 */
export function circulationShare({
  accountId,
  free,
  isMultisig,
  isDepositOnly,
  hasMinedBlocks,
  supply
}: CirculationShareInput): CirculationShare {
  if (
    accountAddressType({ isMultisig, isDepositOnly, hasMinedBlocks }) !==
    'transparent'
  ) {
    return { status: 'unmeasurable' };
  }

  if (supply.circulating <= BigInt(0)) {
    return { status: 'error', message: 'Circulating supply is zero' };
  }

  let circulatingHeld = BigInt(free);
  if (accountId === KNOWN_ADDRESSES.vestingContract.address) {
    const locked = supply.total - supply.circulating;
    circulatingHeld -= locked;
    if (circulatingHeld < BigInt(0)) {
      return {
        status: 'error',
        message: 'Balance is below locked vesting'
      };
    }
  }

  if (circulatingHeld > supply.circulating) {
    return {
      status: 'error',
      message: 'Balance exceeds circulating supply'
    };
  }

  return {
    status: 'share',
    percent: formatPercent(circulatingHeld, supply.circulating)
  };
}
