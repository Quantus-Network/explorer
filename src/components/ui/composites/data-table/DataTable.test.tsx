import type { ColumnDef } from '@tanstack/react-table';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { render } from '@testing-library/react';
import { JSDOM } from 'jsdom';

import { DataTable } from './DataTable';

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

/** Below the md breakpoint, so DataTable renders mobile cards. */
Object.assign(dom.window, {
  matchMedia: (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {}
  })
});

interface Row {
  id: string;
}

const columns: ColumnDef<Row>[] = [
  {
    id: 'meta_value',
    header: 'Meta value',
    cell: (props) =>
      `meta:${String(props.table.options.meta?.totalCountUnknown)}`
  }
];

function MetaTable({ totalCountUnknown }: { totalCountUnknown: boolean }) {
  const table = useReactTable<Row>({
    data: [{ id: 'row-1' }],
    columns,
    getCoreRowModel: getCoreRowModel(),
    meta: { totalCountUnknown }
  });

  return (
    <DataTable
      table={table}
      fetch={{ status: 'success', errorFallback: null }}
      withControls
    />
  );
}

describe('DataTable mobile cards with controls', () => {
  it('passes the table meta to cells, including later changes', () => {
    const view = render(<MetaTable totalCountUnknown />);

    expect(view.getByText('meta:true')).toBeTruthy();

    view.rerender(<MetaTable totalCountUnknown={false} />);

    expect(view.getByText('meta:false')).toBeTruthy();
  });
});
