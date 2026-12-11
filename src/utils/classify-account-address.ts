import type {
  AccountAddressType,
  AccountRole
} from '@/constants/account-types';

export interface AccountAddressClassification {
  isHighSecurity: boolean;
  isGuardian: boolean;
  isMultisig: boolean;
  /** Null when the indexer has no account row yet. */
  isDepositOnly: boolean | null;
  hasMinedBlocks: boolean;
}

/**
 * A multisig is always transparent, although the indexer keeps it deposit-only.
 * Keep in sync with `accountTypeWhere` in `account-type-filter.ts`.
 */
export function accountAddressType({
  isMultisig,
  isDepositOnly,
  hasMinedBlocks
}: Pick<
  AccountAddressClassification,
  'isMultisig' | 'isDepositOnly' | 'hasMinedBlocks'
>): AccountAddressType {
  if (!isMultisig && isDepositOnly === true) {
    return hasMinedBlocks ? 'encrypted' : 'potential_encrypted';
  }

  return 'transparent';
}

/** Roles in badge order. */
export function accountRoles({
  isMultisig,
  isHighSecurity,
  isGuardian
}: Pick<
  AccountAddressClassification,
  'isMultisig' | 'isHighSecurity' | 'isGuardian'
>): AccountRole[] {
  const roles: AccountRole[] = [];
  if (isMultisig) roles.push('multisig');
  if (isHighSecurity) roles.push('high_security');
  if (isGuardian) roles.push('guardian');
  return roles;
}
