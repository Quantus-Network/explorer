import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable
} from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { print } from 'graphql';
import { JSDOM } from 'jsdom';
import type { PropsWithChildren } from 'react';
import * as React from 'react';

import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';
import type { AccountResponse } from '@/schemas';

import {
  accounts,
  GET_ACCOUNT_BY_ID,
  GET_ACCOUNTS,
  GET_FILTERED_ACCOUNTS
} from './accounts';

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
  IS_REACT_ACT_ENVIRONMENT: true
});

describe('account queries', () => {
  it.each([
    ['GetAccounts', GET_ACCOUNTS],
    ['GetFilteredAccounts', GET_FILTERED_ACCOUNTS],
    ['GetAccountById', GET_ACCOUNT_BY_ID]
  ] as const)(
    '%s reads has_mined_blocks instead of peeking minedBlocks',
    (_name, document) => {
      const query = print(document);

      expect(query).toContain('has_mined_blocks');
      expect(query).not.toContain('minedBlocks');
    }
  );
});

const accountById = (free: string): AccountResponse => ({
  account: {
    id: 'qzAccount',
    free,
    reserved: '0',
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
});

/** Lets queued indexer responses reach the hook while timers are faked. */
const flushRequests = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        setImmediate(resolve);
      })
  );

describe('accounts.getById', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('requests the account again every DATA_POOL_INTERVAL and returns the new free', async () => {
    jest.useFakeTimers();
    const pages = [accountById('100'), accountById('250')];
    let requests = 0;
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        () =>
          new Observable((observer) => {
            requests += 1;
            const data = pages.shift();
            if (!data) {
              observer.error(new Error('No more account responses'));
              return;
            }
            observer.next({ data });
            observer.complete();
          })
      )
    });
    const wrapper = ({ children }: PropsWithChildren) =>
      React.createElement(ApolloProvider, { client, children });

    const { result, unmount } = renderHook(
      () => accounts.getById().useQuery('qzAccount'),
      { wrapper }
    );
    await flushRequests();
    expect(result.current.data?.account?.free).toBe('100');

    act(() => jest.advanceTimersByTime(DATA_POOL_INTERVAL));
    await flushRequests();

    expect(requests).toBe(2);
    expect(result.current.data?.account?.free).toBe('250');
    unmount();
  });
});
