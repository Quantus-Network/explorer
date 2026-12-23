import { act, fireEvent, waitFor } from '@testing-library/react';
import { toast } from 'sonner';

import { NetworkProvider } from '@/components/common/network-provider/network-provider';
import { renderIndexerPage } from '@/test/render-indexer-page';

import { RawTransaction } from './RawTransaction';

const ID = `0x${'ab'.repeat(32)}`;
const indexed = { extrinsic: { __typename: 'extrinsic', raw: '\\x84beef' } };

const toggle = { name: 'Raw transaction' };
const copyButton = { name: 'Copy' };

const mockClipboard = (writeText: (text: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText }
  });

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

  it.each([
    ['84beef', '3 bytes'],
    ['84'.repeat(7303), '7,303 bytes']
  ])(
    'shows the size in the title bar once the bytes load',
    async (raw, size) => {
      const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
        { extrinsic: { __typename: 'extrinsic', raw: `\\x${raw}` } }
      ]);
      const button = await view.findByRole('button', toggle);
      fireEvent.click(button);

      await view.findByText(`0x${raw}`);
      expect(button.textContent).toContain(size);
    }
  );

  it('shows no Copy or size while folded', async () => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      indexed
    ]);
    const button = await view.findByRole('button', toggle);
    expect(view.queryByRole('button', copyButton)).toBeNull();
    expect(button.textContent).not.toContain('bytes');

    fireEvent.click(button);
    await view.findByRole('button', copyButton);
    expect(button.textContent).toContain('3 bytes');

    fireEvent.click(button);
    expect(view.queryByRole('button', copyButton)).toBeNull();
    expect(button.textContent).not.toContain('bytes');
  });

  it.each([
    ['a failed request', new Error('indexer down')],
    ['missing bytes', { extrinsic: { __typename: 'extrinsic', raw: null } }]
  ])('shows no Copy or size while loading or after %s', async (_, response) => {
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      response
    ]);
    const button = await view.findByRole('button', toggle);
    fireEvent.click(button);
    expect(view.queryByRole('alert')).toBeNull();
    expect(view.queryByRole('button', copyButton)).toBeNull();
    expect(button.textContent).not.toContain('bytes');

    await view.findByRole('alert');
    expect(view.queryByRole('button', copyButton)).toBeNull();
    expect(button.textContent).not.toContain('bytes');
  });

  it('does not fold when copying', async () => {
    mockClipboard(async () => {});
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      indexed
    ]);
    const button = await view.findByRole('button', toggle);
    fireEvent.click(button);
    fireEvent.click(await view.findByRole('button', copyButton));

    await view.findByRole('button', { name: 'Copied' });
    expect(view.queryByText('0x84beef')).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('confirms a copy, then resets', async () => {
    mockClipboard(async () => {});
    const success = jest.spyOn(toast, 'success');
    const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
      indexed
    ]);
    fireEvent.click(await view.findByRole('button', toggle));
    const copy = await view.findByRole('button', copyButton);

    jest.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(copy);
      });
      expect(copy.textContent).toBe('Copied');
      expect(success).toHaveBeenCalledWith('Raw transaction copied!');

      act(() => {
        jest.advanceTimersByTime(1599);
      });
      expect(copy.textContent).toBe('Copied');

      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(copy.textContent).toBe('Copy');
    } finally {
      jest.useRealTimers();
      success.mockRestore();
    }
  });

  it('does not confirm a failed copy', async () => {
    mockClipboard(async () => {
      throw new Error('denied');
    });
    const failure = jest.spyOn(toast, 'error');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const view = renderIndexerPage(<RawTransaction extrinsicId={ID} />, [
        indexed
      ]);
      fireEvent.click(await view.findByRole('button', toggle));
      const copy = await view.findByRole('button', copyButton);
      fireEvent.click(copy);

      await waitFor(() =>
        expect(failure).toHaveBeenCalledWith('Failed to copy!')
      );
      expect(copy.textContent).toBe('Copy');
    } finally {
      failure.mockRestore();
      warn.mockRestore();
    }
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
