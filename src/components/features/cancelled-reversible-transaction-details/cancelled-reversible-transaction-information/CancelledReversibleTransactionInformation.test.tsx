import { fireEvent } from '@testing-library/react';

import { NetworkProvider } from '@/components/common/network-provider/network-provider';
import { renderIndexerPage } from '@/test/render-indexer-page';

import { CancelledReversibleTransactionInformation } from './CancelledReversibleTransactionInformation';

const HASH = `0x${'ab'.repeat(32)}`;

const empty = { cancelledReversibleTransactions: [] };

describe('CancelledReversibleTransactionInformation indexing state', () => {
  it('shows the not indexed yet notice for a well-formed hash the indexer lacks', async () => {
    const view = renderIndexerPage(
      <CancelledReversibleTransactionInformation txId={HASH} />,
      [empty]
    );

    await view.findByText('Not indexed yet');
    expect(view.getByText(HASH)).toBeTruthy();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });

  it('shows the 404 page for a malformed id the indexer lacks', async () => {
    const view = renderIndexerPage(
      <CancelledReversibleTransactionInformation txId="not-a-hash" />,
      [empty]
    );

    await view.findByText('This page doesn’t exist');
    expect(view.queryByText('Not indexed yet')).toBeNull();
  });
});

describe('CancelledReversibleTransactionInformation raw bytes and mortality', () => {
  const extrinsic = {
    id: `0x${'cd'.repeat(32)}`,
    pallet: 'ReversibleTransfers',
    call: 'call',
    mortality: 'IMMORTAL',
    mortality_period: null,
    valid_from_block: null,
    valid_to_block: null
  };
  const response = (fields: Record<string, unknown>) => ({
    cancelledReversibleTransactions: [
      {
        tx_id: HASH,
        timestamp: '2026-12-15T00:00:00.000Z',
        block: { height: 42 },
        cancelledBy: { id: 'qzFrom' },
        scheduledTransfer: {
          amount: '1000',
          fee: '10',
          scheduled_at: '2026-12-16T00:00:00.000Z',
          from: { id: 'qzFrom' },
          to: { id: 'qzTo' }
        },
        ...fields
      }
    ]
  });

  it('shows the mortality and loads the raw bytes of its extrinsic', async () => {
    const view = renderIndexerPage(
      <CancelledReversibleTransactionInformation txId={HASH} />,
      [
        response({ extrinsic }),
        { extrinsic: { __typename: 'extrinsic', raw: '\\x84beef' } }
      ]
    );

    await view.findByText('Immortal');
    fireEvent.click(view.getByRole('button', { name: 'Raw transaction' }));

    await view.findByText('0x84beef');
    expect(view.requests[1]).toEqual({ id: extrinsic.id });
  });

  it('shows neither on planck and does not ask its indexer for them', async () => {
    const { id, pallet, call } = extrinsic;
    const view = renderIndexerPage(
      <NetworkProvider defaultNetwork="planck" storageKey="reversible-test">
        <CancelledReversibleTransactionInformation txId={HASH} />
      </NetworkProvider>,
      [response({ extrinsic: { id, pallet, call } })]
    );

    await view.findByText(id);
    expect(view.queryByText('Mortality')).toBeNull();
    expect(view.queryByRole('button', { name: 'Raw transaction' })).toBeNull();
    expect(view.queries).toHaveLength(1);
    expect(view.queries[0]).not.toContain('mortality');
  });
});
