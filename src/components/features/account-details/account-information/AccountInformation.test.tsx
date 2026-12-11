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
import type { AccountResponse, PendingTransferTotalsResponse } from '@/schemas';
import { formatMonetaryValue } from '@/utils/formatter';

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

const pendingTotals: PendingTransferTotalsResponse = {
  inbound: { aggregate: { sum: { amount: PENDING_INBOUND } } },
  outbound: { aggregate: { sum: { amount: PENDING_OUTBOUND } } }
};

const renderAccountInformation = (
  respond: () => Promise<PendingTransferTotalsResponse>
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
        <AccountInformation accountId={ACCOUNT} query={accountQuery} />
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
