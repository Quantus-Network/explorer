import type { QueryResult } from '@apollo/client';
import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable
} from '@apollo/client';
import { cleanup, render, waitFor, within } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { NetworkProvider } from '@/components/common/network-provider/network-provider';
import { KNOWN_ADDRESSES } from '@/constants/known-addresses';
import type { AccountResponse, PendingTransferTotalsResponse } from '@/schemas';
import type { CirculationSupplyState } from '@/utils/circulation-share';
import { formatMonetaryValue } from '@/utils/formatter';
import { getMultisigWalletHref } from '@/utils/get-multisig-wallet-href';

import { AccountInformation } from './AccountInformation';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost'
});
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  navigator: dom.window.navigator,
  localStorage: dom.window.localStorage,
  IS_REACT_ACT_ENVIRONMENT: true
});

jest.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    to,
    ...props
  }: {
    children: React.ReactNode;
    to: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  )
}));

const ACCOUNT = 'qzAccount';
const STORAGE_KEY = 'test-network';
const FREE = '1234500000000';
const RESERVED = '7000000000000';
const PENDING_OUTBOUND = '2000000000000';
const PENDING_INBOUND = '3000000000000';

const accountQuery = {
  loading: false,
  data: {
    account: {
      id: ACCOUNT,
      free: FREE,
      reserved: RESERVED,
      is_deposit_only: false,
      has_mined_blocks: false
    },
    accountStats: {
      total_cancelled_transfers: 0,
      total_executed_transfers: 0,
      total_immediate_transfers: 0,
      total_mined_blocks: 0,
      total_rewards: 0,
      total_scheduled_transfers: 0
    },
    multisig: null,
    guardian: { aggregate: { totalCount: 0 } },
    beneficiaries: { aggregate: { totalCount: 0 } }
  }
} as QueryResult<AccountResponse>;

/** FREE is 12.345% of this circulating supply. */
const supplyState: CirculationSupplyState = {
  loading: false,
  supply: { total: BigInt(10000000000000), circulating: BigInt(10000000000000) }
};

const pendingTotals: PendingTransferTotalsResponse = {
  inbound: { aggregate: { sum: { amount: PENDING_INBOUND } } },
  outbound: { aggregate: { sum: { amount: PENDING_OUTBOUND } } }
};

const renderAccountInformation = (
  respond: () => Promise<PendingTransferTotalsResponse>,
  accountId: string = ACCOUNT,
  query: QueryResult<AccountResponse> = accountQuery,
  supply: CirculationSupplyState = supplyState
) => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable((observer) => {
          respond().then(
            (data) => {
              observer.next({ data });
              observer.complete();
            },
            (error) => observer.error(error)
          );
        })
    )
  });

  return render(
    <NetworkProvider storageKey={STORAGE_KEY}>
      <ApolloProvider client={client}>
        <AccountInformation
          accountId={accountId}
          query={query}
          supply={supply}
        />
      </ApolloProvider>
    </NetworkProvider>
  );
};

/** The list row (label and value) whose label is `label`. */
const row = (view: ReturnType<typeof render>, label: string) => {
  const element = view.getByText(label).closest('dt')?.parentElement;
  if (!element) throw new Error(`No row labelled ${label}`);
  return element;
};

describe('AccountInformation balances', () => {
  beforeEach(() => {
    localStorage.clear();
    // A stored check phrase keeps the checksum worker out of these tests.
    localStorage.setItem(`quantus:checkphrase:${ACCOUNT}`, 'test phrase');
  });

  afterEach(() => {
    cleanup();
  });

  it('shows free as the balance', async () => {
    const view = renderAccountInformation(() => Promise.resolve(pendingTotals));

    expect(row(view, 'Balance').textContent).toContain(
      formatMonetaryValue(FREE)
    );
    await waitFor(() =>
      expect(row(view, 'Pending Inbound QTC').textContent).toContain(
        formatMonetaryValue(PENDING_INBOUND)
      )
    );
    view.unmount();
  });

  it('shows the pending outbound sum as Pending Outbound, not reserved', async () => {
    const view = renderAccountInformation(() => Promise.resolve(pendingTotals));

    await waitFor(() =>
      expect(row(view, 'Pending Outbound QTC').textContent).toContain(
        formatMonetaryValue(PENDING_OUTBOUND)
      )
    );
    expect(row(view, 'Pending Outbound QTC').textContent).not.toContain(
      formatMonetaryValue(RESERVED)
    );
    view.unmount();
  });

  it('shows the error in both pending rows when the pending query fails', async () => {
    const view = renderAccountInformation(() =>
      Promise.reject(new Error('indexer down'))
    );

    await waitFor(() =>
      expect(
        within(row(view, 'Pending Inbound QTC')).getByRole('alert')
      ).toBeTruthy()
    );
    expect(
      within(row(view, 'Pending Outbound QTC')).getByRole('alert')
    ).toBeTruthy();
    view.unmount();
  });

  it('omits both pending rows on planck', () => {
    localStorage.setItem(STORAGE_KEY, 'planck');

    const view = renderAccountInformation(() =>
      Promise.reject(new Error('planck has no pending status query'))
    );

    expect(view.getByText('Balance')).toBeTruthy();
    expect(view.queryByText('Pending Inbound QTC')).toBeNull();
    expect(view.queryByText('Pending Outbound QTC')).toBeNull();
    view.unmount();
  });
});

describe('AccountInformation account type', () => {
  const respond = () => Promise.resolve(pendingTotals);

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('has no Tags row', () => {
    localStorage.setItem(`quantus:checkphrase:${ACCOUNT}`, 'test phrase');

    const view = renderAccountInformation(respond);

    expect(view.getByText('Account type')).toBeTruthy();
    expect(view.queryByText('Tags')).toBeNull();
  });

  it('shows the known-address name as a badge in the account type', () => {
    const { address } = KNOWN_ADDRESSES.minting;
    localStorage.setItem(`quantus:checkphrase:${address}`, 'test phrase');

    const view = renderAccountInformation(respond, address, {
      ...accountQuery,
      data: {
        ...accountQuery.data,
        account: { ...accountQuery.data!.account!, id: address }
      }
    } as QueryResult<AccountResponse>);

    expect(
      within(row(view, 'Account type')).getByText('Minting Address')
    ).toBeTruthy();
  });

  it('links the Multisig badge to the multisig wallet', () => {
    localStorage.setItem(`quantus:checkphrase:${ACCOUNT}`, 'test phrase');

    const view = renderAccountInformation(respond, ACCOUNT, {
      ...accountQuery,
      data: { ...accountQuery.data, multisig: { id: ACCOUNT } }
    } as QueryResult<AccountResponse>);

    const badge = within(row(view, 'Account type')).getByText('Multisig');
    expect(badge.closest('a')?.getAttribute('href')).toBe(
      getMultisigWalletHref(ACCOUNT)
    );
    expect(
      within(row(view, 'Account type')).getByText('Transparent').closest('a')
    ).toBeNull();
  });
});

describe('AccountInformation share of circulation', () => {
  const respond = () => Promise.resolve(pendingTotals);

  const withAccount = (
    account: Partial<NonNullable<AccountResponse['account']>>
  ) =>
    ({
      ...accountQuery,
      data: {
        ...accountQuery.data,
        account: { ...accountQuery.data!.account!, ...account }
      }
    }) as QueryResult<AccountResponse>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(`quantus:checkphrase:${ACCOUNT}`, 'test phrase');
  });

  afterEach(() => {
    cleanup();
  });

  it('shows a transparent account balance as a percent of circulating supply', () => {
    const view = renderAccountInformation(respond);

    expect(row(view, 'Share of Circulation').textContent).toContain('12.345%');
  });

  it('shows a dash and no percent for an encrypted account', () => {
    const view = renderAccountInformation(
      respond,
      ACCOUNT,
      withAccount({ is_deposit_only: true, has_mined_blocks: true })
    );

    const share = row(view, 'Share of Circulation');
    expect(share.textContent).toContain('—');
    expect(share.textContent).not.toContain('%');
    // The explanation lives in the label tooltip, not in the value.
    expect(share.querySelector('dd button')).toBeNull();
    expect(share.querySelector('dt button')).not.toBeNull();
  });

  it('counts only the Vesting Contract balance above locked vesting', () => {
    const { address } = KNOWN_ADDRESSES.vestingContract;
    localStorage.setItem(`quantus:checkphrase:${address}`, 'test phrase');

    // Locked vesting = 12e12 - 10e12 = 2e12, so (3e12 - 2e12) / 10e12 = 10%.
    const view = renderAccountInformation(
      respond,
      address,
      withAccount({ id: address, free: '3000000000000' }),
      {
        loading: false,
        supply: {
          total: BigInt(12000000000000),
          circulating: BigInt(10000000000000)
        }
      }
    );

    expect(row(view, 'Share of Circulation').textContent).toContain('10%');
  });

  it('shows a skeleton in the row while the supply loads', () => {
    const view = renderAccountInformation(respond, ACCOUNT, accountQuery, {
      loading: true
    });

    const share = row(view, 'Share of Circulation');
    expect(share.querySelector('.animate-pulse')).not.toBeNull();
    expect(share.textContent).not.toContain('%');
  });

  it('shows an inline error in the row when the supply query fails', () => {
    const view = renderAccountInformation(respond, ACCOUNT, accountQuery, {
      loading: false,
      error: new Error('supply down')
    });

    expect(
      within(row(view, 'Share of Circulation')).getByRole('alert').textContent
    ).toContain('supply down');
  });
});
