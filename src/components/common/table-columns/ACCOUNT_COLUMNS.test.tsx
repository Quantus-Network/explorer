import {
  flexRender,
  getCoreRowModel,
  useReactTable
} from '@tanstack/react-table';
import { render } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { KNOWN_ADDRESSES } from '@/constants/known-addresses';
import type { AccountListItem } from '@/schemas';
import type { CirculationSupplyState } from '@/utils/circulation-share';

import { ACCOUNT_COLUMNS } from './ACCOUNT_COLUMNS';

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

const vestingContract: AccountListItem = {
  id: KNOWN_ADDRESSES.vestingContract.address,
  free: '0',
  is_deposit_only: false,
  is_high_security: false,
  is_guardian: false,
  is_multisig: false,
  has_mined_blocks: false
};

function AccountTypeCell({ account }: { account: AccountListItem }) {
  const table = useReactTable({
    data: [account],
    columns: ACCOUNT_COLUMNS,
    getCoreRowModel: getCoreRowModel()
  });
  const cell = table
    .getRowModel()
    .rows[0]?.getVisibleCells()
    .find(({ column }) => column.id === 'account_type');
  if (!cell) throw new Error('No account type cell');

  return flexRender(cell.column.columnDef.cell, cell.getContext());
}

describe('ACCOUNT_COLUMNS', () => {
  it('has Address, Account type, Balance and % of Circulation columns, without Tags', () => {
    expect(ACCOUNT_COLUMNS.map((column) => column.id)).toEqual([
      'id',
      'account_type',
      'free',
      'circulation_share'
    ]);
  });

  it('shows a known-address name as a badge in the account type', () => {
    const view = render(<AccountTypeCell account={vestingContract} />);

    expect(view.getByText('Transparent')).toBeTruthy();
    expect(view.getByText('Vesting Contract')).toBeTruthy();
  });
});

const transparentAccount: AccountListItem = {
  id: 'qzAccount',
  free: '25',
  is_deposit_only: false,
  is_high_security: false,
  is_guardian: false,
  is_multisig: false,
  has_mined_blocks: false
};

const loadedSupply: CirculationSupplyState = {
  loading: false,
  supply: { total: BigInt(100), circulating: BigInt(100) }
};

function CirculationShareCell({
  account,
  supply
}: {
  account: AccountListItem;
  supply: CirculationSupplyState;
}) {
  const table = useReactTable({
    data: [account],
    columns: ACCOUNT_COLUMNS,
    getCoreRowModel: getCoreRowModel(),
    meta: { circulationSupply: supply }
  });
  const cell = table
    .getRowModel()
    .rows[0]?.getVisibleCells()
    .find(({ column }) => column.id === 'circulation_share');
  if (!cell) throw new Error('No circulation share cell');

  return <div>{flexRender(cell.column.columnDef.cell, cell.getContext())}</div>;
}

describe('ACCOUNT_COLUMNS % of Circulation', () => {
  it('shows a transparent account balance as a percent of circulating supply', () => {
    const view = render(
      <CirculationShareCell
        account={transparentAccount}
        supply={loadedSupply}
      />
    );

    expect(view.container.textContent).toContain('25%');
  });

  it('shows a dash and no percent for an encrypted account', () => {
    const view = render(
      <CirculationShareCell
        account={{
          ...transparentAccount,
          is_deposit_only: true,
          has_mined_blocks: true
        }}
        supply={loadedSupply}
      />
    );

    expect(view.container.textContent).toContain('—');
    expect(view.container.textContent).not.toContain('%');
    expect(view.container.querySelector('button')).toBeNull();
  });

  it('explains the column, encrypted accounts included, in a header tooltip', () => {
    function CirculationShareHeader() {
      const table = useReactTable({
        data: [transparentAccount],
        columns: ACCOUNT_COLUMNS,
        getCoreRowModel: getCoreRowModel(),
        meta: { circulationSupply: loadedSupply }
      });
      const header = table
        .getHeaderGroups()[0]
        ?.headers.find(({ column }) => column.id === 'circulation_share');
      if (!header) throw new Error('No circulation share header');

      return (
        <div>
          {flexRender(header.column.columnDef.header, header.getContext())}
        </div>
      );
    }

    const view = render(<CirculationShareHeader />);

    expect(view.container.textContent).toContain('% of Circulation');
    expect(view.container.querySelector('button')).not.toBeNull();
  });

  it('shows a skeleton while the supply loads', () => {
    const view = render(
      <CirculationShareCell
        account={transparentAccount}
        supply={{ loading: true }}
      />
    );

    expect(view.container.querySelector('.animate-pulse')).not.toBeNull();
    expect(view.container.textContent).not.toContain('%');
  });

  it('shows an inline error when the supply query fails', () => {
    const view = render(
      <CirculationShareCell
        account={transparentAccount}
        supply={{ loading: false, error: new Error('supply down') }}
      />
    );

    expect(view.getByRole('alert').textContent).toContain('supply down');
  });
});
