import { render } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { badgeVariants } from '@/components/ui/badge';
import {
  ACCOUNT_TYPE_LABELS,
  ACCOUNT_TYPES,
  type AccountAddressType
} from '@/constants/account-types';
import type { AccountAddressClassification } from '@/utils/classify-account-address';

import { AccountAddressLabel } from './AccountAddressLabel';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  navigator: dom.window.navigator,
  IS_REACT_ACT_ENVIRONMENT: true
});

const transparent: AccountAddressClassification = {
  isHighSecurity: false,
  isGuardian: false,
  isMultisig: false,
  isDepositOnly: false,
  hasMinedBlocks: false
};

const ADDRESS_TYPES: Record<AccountAddressType, AccountAddressClassification> =
  {
    transparent,
    potential_encrypted: { ...transparent, isDepositOnly: true },
    encrypted: { ...transparent, isDepositOnly: true, hasMinedBlocks: true }
  };

const everyRole: AccountAddressClassification = {
  ...transparent,
  isMultisig: true,
  isHighSecurity: true,
  isGuardian: true
};

/** Text of each part of the label, in display order. */
const parts = (container: HTMLElement) =>
  Array.from(container.firstElementChild?.children ?? []).map(
    (part) => part.textContent
  );

describe('AccountAddressLabel', () => {
  it('uses the agreed display names in filter order', () => {
    expect(ACCOUNT_TYPES.map((type) => ACCOUNT_TYPE_LABELS[type])).toEqual([
      'Transparent',
      'Potentially Encrypted',
      'Encrypted',
      'Advanced',
      'Guardian',
      'Multisig'
    ]);
  });

  it.each(Object.keys(ADDRESS_TYPES) as AccountAddressType[])(
    'shows a %s account without roles as its label and no badges',
    (type) => {
      const { container } = render(
        <AccountAddressLabel {...ADDRESS_TYPES[type]} />
      );

      expect(parts(container)).toEqual([ACCOUNT_TYPE_LABELS[type]]);
    }
  );

  it('shows the address type, then Multisig, Advanced and Guardian badges', () => {
    const { container } = render(
      <AccountAddressLabel {...everyRole} isDepositOnly hasMinedBlocks />
    );

    expect(parts(container)).toEqual([
      'Transparent',
      'Multisig',
      'Advanced',
      'Guardian'
    ]);
  });

  it('shows known-address names after the roles in one neutral badge style', () => {
    const { container, getByText } = render(
      <AccountAddressLabel
        {...everyRole}
        tags={['Vesting Contract', 'Minting Address']}
      />
    );

    expect(parts(container)).toEqual([
      'Transparent',
      'Multisig',
      'Advanced',
      'Guardian',
      'Vesting Contract',
      'Minting Address'
    ]);
    const neutral = badgeVariants({ variant: 'neutral' });
    expect(getByText('Vesting Contract').className).toBe(neutral);
    expect(getByText('Minting Address').className).toBe(neutral);
    for (const role of ['Multisig', 'Advanced', 'Guardian']) {
      expect(getByText(role).className).not.toBe(neutral);
    }
  });
});
