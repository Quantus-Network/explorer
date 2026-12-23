import { fireEvent, waitFor } from '@testing-library/react';

import { NetworkProvider } from '@/components/common/network-provider/network-provider';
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

describe('TransactionInformation raw bytes and mortality', () => {
  const mortal = {
    mortality: 'MORTAL',
    mortality_period: 64,
    valid_from_block: 565081,
    valid_to_block: 565144
  };

  const page = (fields: Record<string, unknown>) => ({
    ...indexed,
    extrinsics: [{ ...indexed.extrinsics[0], ...fields }]
  });

  it('shows the mortality and a folded raw transaction', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      page(mortal)
    ]);

    await view.findByText(
      'Mortal · 64 blocks (valid from #565,081 to #565,144)'
    );
    expect(view.getByText('Mortality')).toBeTruthy();
    expect(
      view
        .getByRole('button', { name: 'Raw transaction' })
        .getAttribute('aria-expanded')
    ).toBe('false');
    expect(view.requests).toHaveLength(1);
  });

  it('hides the mortality row for an unsigned transaction', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      page({
        signer: null,
        mortality: null,
        mortality_period: null,
        valid_from_block: null,
        valid_to_block: null
      })
    ]);

    await view.findByText('Balances.transfer_keep_alive');
    expect(view.queryByText('Mortality')).toBeNull();
  });

  it('keeps the page when the raw bytes fail to load', async () => {
    const view = renderIndexerPage(<TransactionInformation hash={HASH} />, [
      page(mortal),
      new Error('raw down')
    ]);

    fireEvent.click(
      await view.findByRole('button', { name: 'Raw transaction' })
    );

    expect((await view.findByRole('alert')).textContent).toContain('raw down');
    expect(view.getByText('Balances.transfer_keep_alive')).toBeTruthy();
    expect(view.queryByText('Something went wrong')).toBeNull();
  });

  it('shows neither on planck and does not ask its indexer for them', async () => {
    const view = renderIndexerPage(
      <NetworkProvider defaultNetwork="planck" storageKey="transaction-test">
        <TransactionInformation hash={HASH} />
      </NetworkProvider>,
      [indexed]
    );

    await view.findByText('Balances.transfer_keep_alive');
    expect(view.queryByText('Mortality')).toBeNull();
    expect(view.queryByRole('button', { name: 'Raw transaction' })).toBeNull();
    expect(view.queries).toHaveLength(1);
    expect(view.queries[0]).not.toContain('mortality');
  });
});
