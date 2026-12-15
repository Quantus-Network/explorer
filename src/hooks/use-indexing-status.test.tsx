import { renderHook } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';

import type { UseIndexingStatusArgs } from './use-indexing-status';
import { useIndexingStatus } from './use-indexing-status';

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

const HASH = `0x${'ab'.repeat(32)}`;

const setup = (
  initial: Pick<UseIndexingStatusArgs, 'id' | 'loading' | 'found'>
) => {
  const startPolling = jest.fn();
  const stopPolling = jest.fn();
  const view = renderHook(
    (props: Pick<UseIndexingStatusArgs, 'id' | 'loading' | 'found'>) =>
      useIndexingStatus({ ...props, startPolling, stopPolling }),
    { initialProps: initial }
  );

  return { ...view, startPolling, stopPolling };
};

describe('useIndexingStatus', () => {
  it('returns loading while the query loads, without polling', () => {
    const { result, startPolling, unmount } = setup({
      id: HASH,
      loading: true,
      found: false
    });

    expect(result.current).toBe('loading');
    expect(startPolling).not.toHaveBeenCalled();
    unmount();
  });

  it('returns found when the record exists, without polling', () => {
    const { result, startPolling, unmount } = setup({
      id: HASH,
      loading: false,
      found: true
    });

    expect(result.current).toBe('found');
    expect(startPolling).not.toHaveBeenCalled();
    unmount();
  });

  it('returns pending and polls every DATA_POOL_INTERVAL when a well-formed hash is missing', () => {
    const { result, startPolling, unmount } = setup({
      id: HASH,
      loading: false,
      found: false
    });

    expect(result.current).toBe('pending');
    expect(startPolling).toHaveBeenCalledTimes(1);
    expect(startPolling).toHaveBeenCalledWith(DATA_POOL_INTERVAL);
    unmount();
  });

  it('returns not-found and never polls when a malformed id is missing', () => {
    const { result, startPolling, unmount } = setup({
      id: 'not-a-hash',
      loading: false,
      found: false
    });

    expect(result.current).toBe('not-found');
    expect(startPolling).not.toHaveBeenCalled();
    unmount();
  });

  it('moves from pending to found and stops polling when the record appears', () => {
    const { result, rerender, stopPolling, unmount } = setup({
      id: HASH,
      loading: false,
      found: false
    });
    expect(result.current).toBe('pending');
    expect(stopPolling).not.toHaveBeenCalled();

    rerender({ id: HASH, loading: false, found: true });

    expect(result.current).toBe('found');
    expect(stopPolling).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('restarts polling when the pending id changes', () => {
    const otherHash = `0x${'cd'.repeat(32)}`;
    const { rerender, startPolling, stopPolling, unmount } = setup({
      id: HASH,
      loading: false,
      found: false
    });
    expect(startPolling).toHaveBeenCalledTimes(1);

    rerender({ id: otherHash, loading: false, found: false });

    expect(stopPolling).toHaveBeenCalledTimes(1);
    expect(startPolling).toHaveBeenCalledTimes(2);
    expect(startPolling).toHaveBeenLastCalledWith(DATA_POOL_INTERVAL);
    unmount();
  });

  it('stops polling on unmount while pending', () => {
    const { stopPolling, unmount } = setup({
      id: HASH,
      loading: false,
      found: false
    });
    expect(stopPolling).not.toHaveBeenCalled();

    unmount();

    expect(stopPolling).toHaveBeenCalledTimes(1);
  });
});
