import { fireEvent, waitFor } from '@testing-library/react';

import { renderIndexerPage } from '@/test/render-indexer-page';

import { TransactionInformation } from './TransactionInformation';

const HASH = `0x${'ab'.repeat(32)}`;

const empty = { extrinsics: [], transfersByExtrinsic: [], transfersById: [] };

const indexed = {
  extrinsics: [
    {
      id: HASH,
      pallet: 'Balances',
      call: 'transfer_keep_alive',
      success: true,
      fee: '1000',
      timestamp: '2026-12-15T00:00:00.000Z',
      index_in_block: 1,
      signer: { id: 'qzSigner' },
      block: { height: 42 }
    }
  ],
  transfersByExtrinsic: [],
  transfersById: []
};

describe('TransactionInformation indexing state', () => {
  it('shows the not indexed yet notice for a well-formed hash the indexer lacks', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      empty
    ]);

    await view.findByText('Not indexed yet');
    expect(view.getByText(HASH)).toBeTruthy();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });

  it('shows the 404 page for a malformed id the indexer lacks', async () => {
    const view = renderIndexerPage(
      <TransactionInformation hash="not-a-hash" />,
      [empty]
    );

    await view.findByText('This page doesn’t exist');
    expect(view.queryByText('Not indexed yet')).toBeNull();
  });

  it('shows the transaction once Check now finds it indexed', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      empty,
      indexed
    ]);
    await view.findByText('Not indexed yet');

    fireEvent.click(view.getByRole('button', { name: 'Check now' }));

    await view.findByText('Balances.transfer_keep_alive');
    expect(view.queryByText('Not indexed yet')).toBeNull();
    await waitFor(() => expect(view.requests).toHaveLength(2));
  });

  it('shows the error page when the indexer query fails', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      new Error('indexer down')
    ]);

    await view.findByText('Something went wrong');
    expect(view.getByText('indexer down')).toBeTruthy();
    expect(view.queryByText('Not indexed yet')).toBeNull();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });
});
