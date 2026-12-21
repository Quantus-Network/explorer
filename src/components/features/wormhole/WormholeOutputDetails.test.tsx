import { act, fireEvent } from '@testing-library/react';
import * as React from 'react';

import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';
import { renderIndexerPage } from '@/test/render-indexer-page';

import { WormholeOutputInformation } from './WormholeOutputDetails';

const HASH = `0x${'ab'.repeat(32)}`;

const OTHER_HASH = `0x${'cd'.repeat(32)}`;

const empty = { wormholeExtrinsicById: null, wormholeNullifiers: [] };

/** Lets queued indexer responses reach the page while timers are faked. */
const flushRequests = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        setImmediate(resolve);
      })
  );

/** One mounted page whose id changes, like client-side route navigation. */
function SwitchableWormholePage() {
  const [id, setId] = React.useState(HASH);

  return (
    <>
      <button type="button" onClick={() => setId(HASH)}>
        Show A
      </button>
      <button type="button" onClick={() => setId(OTHER_HASH)}>
        Show B
      </button>
      <WormholeOutputInformation id={id} />
    </>
  );
}

describe('WormholeOutputInformation indexing state', () => {
  it('shows the not indexed yet notice for a well-formed hash the indexer lacks', async () => {
    const view = renderIndexerPage(<WormholeOutputInformation id={HASH} />, [
      empty
    ]);

    await view.findByText('Not indexed yet');
    expect(view.getByText(HASH)).toBeTruthy();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });

  it('keeps polling a cached missing hash after navigating away and back', async () => {
    const view = renderIndexerPage(<SwitchableWormholePage />, [
      empty,
      empty,
      empty
    ]);
    await view.findByText('Not indexed yet');

    fireEvent.click(view.getByRole('button', { name: 'Show B' }));
    await view.findByText(OTHER_HASH);
    expect(view.requests).toEqual([{ id: HASH }, { id: OTHER_HASH }]);

    jest.useFakeTimers();
    try {
      // A's empty result is cached, so returning to it sends no request.
      fireEvent.click(view.getByRole('button', { name: 'Show A' }));
      await flushRequests();
      expect(view.getByText(HASH)).toBeTruthy();
      expect(view.requests).toHaveLength(2);

      act(() => jest.advanceTimersByTime(DATA_POOL_INTERVAL));
      await flushRequests();

      expect(view.requests).toEqual([
        { id: HASH },
        { id: OTHER_HASH },
        { id: HASH }
      ]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows the 404 page for a malformed id the indexer lacks', async () => {
    const view = renderIndexerPage(
      <WormholeOutputInformation id="not-a-hash" />,
      [empty]
    );

    await view.findByText('This page doesn’t exist');
    expect(view.queryByText('Not indexed yet')).toBeNull();
  });
});

describe('WormholeOutputInformation raw bytes and mortality', () => {
  it('shows neither, since the indexer stores no wormhole proofs', async () => {
    const view = renderIndexerPage(<WormholeOutputInformation id={HASH} />, [
      {
        wormholeExtrinsicById: {
          id: HASH,
          extrinsic: {
            id: OTHER_HASH,
            pallet: 'Wormhole',
            call: 'verify_public_batch'
          },
          total_amount: '1000',
          output_count: 0,
          timestamp: '2026-12-15T00:00:00.000Z',
          block: {
            id: 'block-42',
            height: 42,
            hash: '0xblock',
            timestamp: '2026-12-15T00:00:00.000Z'
          },
          outputs: []
        },
        wormholeNullifiers: []
      }
    ]);

    await view.findByText(OTHER_HASH);
    expect(view.queryByText('Mortality')).toBeNull();
    expect(view.queryByRole('button', { name: 'Raw transaction' })).toBeNull();
  });
});
