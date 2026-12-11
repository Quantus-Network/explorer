import {
  type AccountAddressClassification,
  accountAddressType,
  accountRoles
} from './classify-account-address';

const noRoles = {
  isHighSecurity: false,
  isGuardian: false,
  isMultisig: false
};

describe('accountAddressType', () => {
  it.each([true, false])(
    'classifies an account that is not deposit-only as transparent (hasMinedBlocks: %p)',
    (hasMinedBlocks) => {
      expect(
        accountAddressType({
          isMultisig: false,
          isDepositOnly: false,
          hasMinedBlocks
        })
      ).toBe('transparent');
    }
  );

  it('classifies a deposit-only account that never mined as potentially encrypted', () => {
    expect(
      accountAddressType({
        isMultisig: false,
        isDepositOnly: true,
        hasMinedBlocks: false
      })
    ).toBe('potential_encrypted');
  });

  it('classifies a deposit-only account that has mined as encrypted', () => {
    expect(
      accountAddressType({
        isMultisig: false,
        isDepositOnly: true,
        hasMinedBlocks: true
      })
    ).toBe('encrypted');
  });

  it('classifies a missing account row as transparent', () => {
    expect(
      accountAddressType({
        isMultisig: false,
        isDepositOnly: null,
        hasMinedBlocks: false
      })
    ).toBe('transparent');
  });

  it('ignores Advanced and Guardian flags', () => {
    const advancedGuardian: AccountAddressClassification = {
      isMultisig: false,
      isHighSecurity: true,
      isGuardian: true,
      isDepositOnly: true,
      hasMinedBlocks: true
    };

    expect(accountAddressType(advancedGuardian)).toBe('encrypted');
  });

  it('classifies a multisig as transparent even when the indexer marks it deposit-only', () => {
    expect(
      accountAddressType({
        isMultisig: true,
        isDepositOnly: true,
        hasMinedBlocks: true
      })
    ).toBe('transparent');
  });
});

describe('accountRoles', () => {
  it('gives an account without role flags no roles', () => {
    expect(accountRoles(noRoles)).toEqual([]);
  });

  it('gives a lone guardian flag the guardian role', () => {
    expect(accountRoles({ ...noRoles, isGuardian: true })).toEqual([
      'guardian'
    ]);
  });

  it('lists every role in badge order', () => {
    expect(
      accountRoles({ isMultisig: true, isHighSecurity: true, isGuardian: true })
    ).toEqual(['multisig', 'high_security', 'guardian']);
  });
});
