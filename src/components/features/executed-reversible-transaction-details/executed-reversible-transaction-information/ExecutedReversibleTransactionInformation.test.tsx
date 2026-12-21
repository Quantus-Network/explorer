import { renderIndexerPage } from '@/test/render-indexer-page';

import { ExecutedReversibleTransactionInformation } from './ExecutedReversibleTransactionInformation';

const HASH = `0x${'ab'.repeat(32)}`;

const empty = { executedReversibleTransactions: [] };

describe('ExecutedReversibleTransactionInformation indexing state', () => {
  it('shows the not indexed yet notice for a well-formed hash the indexer lacks', async () => {
    const view = renderIndexerPage(
      <ExecutedReversibleTransactionInformation txId={HASH} />,
      [empty]
    );

    await view.findByText('Not indexed yet');
    expect(view.getByText(HASH)).toBeTruthy();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });

  it('shows the 404 page for a malformed id the indexer lacks', async () => {
    const view = renderIndexerPage(
      <ExecutedReversibleTransactionInformation txId="not-a-hash" />,
      [empty]
    );

    await view.findByText('This page doesn’t exist');
    expect(view.queryByText('Not indexed yet')).toBeNull();
  });
});

describe('ExecutedReversibleTransactionInformation raw bytes and mortality', () => {
  it('shows neither, since the scheduler runs it without a transaction', async () => {
    const view = renderIndexerPage(
      <ExecutedReversibleTransactionInformation txId={HASH} />,
      [
        {
          executedReversibleTransactions: [
            {
              tx_id: HASH,
              timestamp: '2026-12-15T00:00:00.000Z',
              result: 'Ok',
              block: { height: 42 },
              scheduledTransfer: {
                amount: '1000',
                fee: '10',
                scheduled_at: '2026-12-15T00:00:00.000Z',
                from: { id: 'qzFrom' },
                to: { id: 'qzTo' }
              }
            }
          ]
        }
      ]
    );

    await view.findAllByText(HASH);
    expect(view.queryByText('Mortality')).toBeNull();
    expect(view.queryByRole('button', { name: 'Raw transaction' })).toBeNull();
  });
});
