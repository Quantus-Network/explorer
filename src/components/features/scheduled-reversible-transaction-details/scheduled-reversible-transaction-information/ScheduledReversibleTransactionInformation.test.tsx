import { renderIndexerPage } from '@/test/render-indexer-page';

import { ScheduledReversibleTransactionInformation } from './ScheduledReversibleTransactionInformation';

const HASH = `0x${'ab'.repeat(32)}`;

const empty = { scheduledReversibleTransactions: [] };

describe('ScheduledReversibleTransactionInformation indexing state', () => {
  it('shows the not indexed yet notice for a well-formed hash the indexer lacks', async () => {
    const view = renderIndexerPage(
      <ScheduledReversibleTransactionInformation txId={HASH} />,
      [empty]
    );

    await view.findByText('Not indexed yet');
    expect(view.getByText(HASH)).toBeTruthy();
    expect(view.queryByText('This page doesn’t exist')).toBeNull();
  });

  it('shows the 404 page for a malformed id the indexer lacks', async () => {
    const view = renderIndexerPage(
      <ScheduledReversibleTransactionInformation txId="not-a-hash" />,
      [empty]
    );

    await view.findByText('This page doesn’t exist');
    expect(view.queryByText('Not indexed yet')).toBeNull();
  });
});
