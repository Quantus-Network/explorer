import {
  flexRender,
  getCoreRowModel,
  useReactTable
} from '@tanstack/react-table';
import { render } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { KNOWN_ADDRESSES } from '@/constants/known-addresses';
import type { AccountListItem } from '@/schemas';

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
  it('has Address, Account type and Balance columns, without Tags', () => {
    expect(ACCOUNT_COLUMNS.map((column) => column.id)).toEqual([
      'id',
      'account_type',
      'free'
    ]);
  });

  it('shows a known-address name as a badge in the account type', () => {
    const view = render(<AccountTypeCell account={vestingContract} />);

    expect(view.getByText('Transparent')).toBeTruthy();
    expect(view.getByText('Vesting Contract')).toBeTruthy();
  });
});
