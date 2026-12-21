import { fireEvent, waitFor } from '@testing-library/react';

import { NetworkProvider } from '@/components/common/network-provider/network-provider';
import { renderIndexerPage } from '@/test/render-indexer-page';

import { RawTransaction } from './RawTransaction';

const ID = `0x${'ab'.repeat(32)}`;
const indexed = { extrinsic: { __typename: 'extrinsic', raw: '\\x84beef' } };

const toggle = { name: 'Raw transaction' };

describe('RawTransaction', () => {
  it('starts folded and requests nothing until it is opened', async () => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      indexed
    ]);

    const button = await view.findByRole('button', toggle);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(view.requests).toHaveLength(0);

    fireEvent.click(button);

    await view.findByText('0x84beef');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(view.requests).toEqual([{ id: ID }]);
  });

  it('folds again and reopens without a second request', async () => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      indexed
    ]);
    const button = await view.findByRole('button', toggle);
    fireEvent.click(button);
    await view.findByText('0x84beef');

    fireEvent.click(button);
    expect(view.queryByText('0x84beef')).toBeNull();

    fireEvent.click(button);
    await view.findByText('0x84beef');
    expect(view.requests).toHaveLength(1);
  });

  it('copies the full value', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        }
      }
    });
    const raw = '84'.repeat(7303);
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      { extrinsic: { __typename: 'extrinsic', raw: `\\x${raw}` } }
    ]);
    fireEvent.click(await view.findByRole('button', toggle));

    fireEvent.click(await view.findByRole('button', { name: 'Copy' }));

    await waitFor(() => expect(copied).toEqual([`0x${raw}`]));
  });

  it('shows an inline error and loads the bytes on retry', async () => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      new Error('indexer down'),
      indexed
    ]);
    fireEvent.click(await view.findByRole('button', toggle));

    const alert = await view.findByRole('alert');
    expect(alert.textContent).toContain('indexer down');
    expect(view.queryByRole('button', { name: 'Copy' })).toBeNull();

    fireEvent.click(view.getByRole('button', { name: 'Retry' }));

    await view.findByText('0x84beef');
    expect(view.queryByRole('alert')).toBeNull();
  });

  it('shows an error when the indexer has no bytes for the transaction', async () => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      { extrinsic: { __typename: 'extrinsic', raw: null } }
    ]);
    fireEvent.click(await view.findByRole('button', toggle));

    const alert = await view.findByRole('alert');
    expect(alert.textContent).toContain('no raw bytes');
  });

  it('renders nothing on a network whose indexer has no raw bytes', async () => {
    const view = renderIndexerPage(
      <NetworkProvider defaultNetwork="planck" storageKey="raw-test">
        <p>page</p>
        <RawTransaction extrinsicId={ID} />
      </NetworkProvider>,
      []
    );

    await view.findByText('page');
    expect(view.queryByRole('button', toggle)).toBeNull();
    expect(view.requests).toHaveLength(0);
  });
});
