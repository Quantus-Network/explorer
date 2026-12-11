import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable
} from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { JSDOM } from 'jsdom';
import type { PropsWithChildren } from 'react';
import * as React from 'react';

import {
  NetworkProvider,
  useNetwork
} from '@/components/common/network-provider/network-provider';
import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';
import type { PendingTransferTotalsResponse } from '@/schemas';

import { usePendingTransfers } from './use-pending-transfers';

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

const totals = (
  inbound: string | null,
  outbound: string | null
): PendingTransferTotalsResponse => ({
  inbound: { aggregate: { sum: { amount: inbound } } },
  outbound: { aggregate: { sum: { amount: outbound } } }
});

/** Responses each network serves, one per request, in order. */
const responses = new Map<string, Promise<PendingTransferTotalsResponse>[]>();
const requests: { networkName: string; variables: Record<string, unknown> }[] =
  [];

const indexerClient = (networkName: string) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          requests.push({ networkName, variables: operation.variables });
          const response = responses.get(networkName)?.shift();
          if (!response) {
            observer.error(new Error(`No response for ${networkName}`));
            return;
          }
          response.then(
            (data) => {
              observer.next({ data });
              observer.complete();
            },
            (error) => observer.error(error)
          );
        })
    )
  });

const IndexerProvider = ({ children }: PropsWithChildren) => {
  const { networkName } = useNetwork();
  const client = React.useMemo(() => indexerClient(networkName), [networkName]);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
};

const wrapper = ({ children }: PropsWithChildren) => (
  <NetworkProvider storageKey={STORAGE_KEY}>
    <IndexerProvider>{children}</IndexerProvider>
  </NetworkProvider>
);

const renderPendingTransfers = () =>
  renderHook(
    () => ({
      pending: usePendingTransfers(ACCOUNT),
      setNetwork: useNetwork().setNetwork
    }),
    { wrapper }
  );

/** Lets queued indexer responses reach the hook while timers are faked. */
const flushRequests = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        setImmediate(resolve);
      })
  );

describe('usePendingTransfers', () => {
  beforeEach(() => {
    responses.clear();
    requests.length = 0;
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('has no amounts until the query loads, then returns both sums', async () => {
    responses.set('mainnet', [
      Promise.resolve(totals('1000000000000', '2000000000000'))
    ]);

    const { result, unmount } = renderPendingTransfers();

    expect(result.current.pending.supported).toBe(true);
    expect(result.current.pending.inbound).toBeUndefined();
    expect(result.current.pending.outbound).toBeUndefined();
    await waitFor(() =>
      expect(result.current.pending.inbound).toBe(BigInt('1000000000000'))
    );
    expect(result.current.pending.outbound).toBe(BigInt('2000000000000'));
    expect(requests).toEqual([
      { networkName: 'mainnet', variables: { id: ACCOUNT } }
    ]);
    unmount();
  });

  it('returns zero for both when no transfer is pending', async () => {
    responses.set('mainnet', [Promise.resolve(totals(null, null))]);

    const { result, unmount } = renderPendingTransfers();

    await waitFor(() => expect(result.current.pending.inbound).toBe(BigInt(0)));
    expect(result.current.pending.outbound).toBe(BigInt(0));
    unmount();
  });

  it('returns the error when the query fails', async () => {
    responses.set('mainnet', [Promise.reject(new Error('indexer down'))]);

    const { result, unmount } = renderPendingTransfers();

    await waitFor(() =>
      expect(result.current.pending.error?.message).toBe('indexer down')
    );
    expect(result.current.pending.inbound).toBeUndefined();
    expect(result.current.pending.outbound).toBeUndefined();
    unmount();
  });

  it('drops the previous network amounts until the new network responds', async () => {
    responses.set('mainnet', [Promise.resolve(totals('1', '2'))]);
    let respond: (data: PendingTransferTotalsResponse) => void = () => {};
    responses.set('local', [
      new Promise((resolve) => {
        respond = resolve;
      })
    ]);

    const { result, unmount } = renderPendingTransfers();
    await waitFor(() => expect(result.current.pending.inbound).toBe(BigInt(1)));

    act(() => result.current.setNetwork('local'));

    expect(result.current.pending.inbound).toBeUndefined();
    expect(result.current.pending.outbound).toBeUndefined();

    await act(async () => respond(totals('3', '4')));
    await waitFor(() => expect(result.current.pending.inbound).toBe(BigInt(3)));
    expect(result.current.pending.outbound).toBe(BigInt(4));
    unmount();
  });

  it('requests again every DATA_POOL_INTERVAL and returns the new sums', async () => {
    jest.useFakeTimers();
    responses.set('mainnet', [
      Promise.resolve(totals('1', '2')),
      Promise.resolve(totals('5', '6'))
    ]);

    const { result, unmount } = renderPendingTransfers();
    await flushRequests();
    expect(result.current.pending.inbound).toBe(BigInt(1));

    act(() => jest.advanceTimersByTime(DATA_POOL_INTERVAL));
    await flushRequests();

    expect(requests).toHaveLength(2);
    expect(result.current.pending.inbound).toBe(BigInt(5));
    expect(result.current.pending.outbound).toBe(BigInt(6));
    unmount();
  });

  it('sends no request on planck, whose indexer has no transfer status', async () => {
    localStorage.setItem(STORAGE_KEY, 'planck');

    const { result, unmount } = renderPendingTransfers();
    await flushRequests();

    expect(result.current.pending).toEqual({ supported: false });
    expect(requests).toEqual([]);
    unmount();
  });
});
