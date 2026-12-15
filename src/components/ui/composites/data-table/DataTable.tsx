import type { Table as ReactTable } from '@tanstack/react-table';
import {
  flexRender,
  getCoreRowModel,
  useReactTable
} from '@tanstack/react-table';
import * as React from 'react';
import { useMediaQuery } from 'usehooks-ts';

import { cn } from '@/lib/utils';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../table';
import { CheckphraseReadyProvider } from '../checkphrase-ready/CheckphraseReady';
import { EmptyState } from '../empty-state/EmptyState';
import { CardSkeleton } from './CardSkeleton';
import { DataTableCards } from './DataTableCards';
import { RowSkeleton } from './RowSkeleton';
import { TableControls } from './TableControl';

const MD_BREAKPOINT = '(min-width: 768px)';

interface DataTableProps {
  table: ReactTable<any>;
  fetch?: {
    status: 'idle' | 'loading' | 'success' | 'error';
    errorFallback: React.ReactNode;
  };
  withControls?: boolean;
  customCellProps?: Record<string, any>;
  emptyTitle?: string;
  emptyDescription?: string;
}

const SortIndicator = ({
  direction
}: {
  direction: false | 'asc' | 'desc';
}) => {
  if (!direction) return null;

  return (
    <span aria-hidden className="font-mono text-[11px] leading-none">
      {direction === 'asc' ? '↑' : '↓'}
    </span>
  );
};

const getSortingKey = (sorting: { id: string; desc: boolean }[]) =>
  sorting.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(',');

const getPageOriginals = (table: ReactTable<any>) =>
  table.getRowModel().rows.map((row) => row.original);

const areSamePageData = (a: unknown[], b: unknown[]) => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((item, index) => item === b[index]);
};

const checkIfEmptyData = (
  isDesktop: boolean,
  withControls: boolean,
  currentPageCount: number,
  accumulatedData: unknown[]
) => {
  if (isDesktop) return currentPageCount === 0;
  if (withControls) return accumulatedData.length === 0;

  return currentPageCount === 0;
};

export const DataTable = ({
  table,
  fetch,
  withControls = false,
  customCellProps = {},
  emptyTitle,
  emptyDescription
}: DataTableProps) => {
  const isDesktop = useMediaQuery(MD_BREAKPOINT, {
    defaultValue: false,
    initializeWithValue: false
  });

  const { pageSize, pageIndex } = table.getState().pagination;
  const sortingKey = getSortingKey(table.getState().sorting);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  const columnsLength = table.getAllColumns().length;
  const status = fetch?.status ?? 'success';
  const sourceData = table.options.data;

  const [accumulatedData, setAccumulatedData] = React.useState<unknown[]>(() =>
    getPageOriginals(table)
  );

  const prevSortingKeyRef = React.useRef(sortingKey);

  React.useEffect(() => {
    const sortingChanged = prevSortingKeyRef.current !== sortingKey;
    prevSortingKeyRef.current = sortingKey;

    const pageOriginals = getPageOriginals(table);

    if (sortingChanged || pageIndex === 0) {
      setAccumulatedData((prev) =>
        areSamePageData(prev, pageOriginals) ? prev : pageOriginals
      );
      return;
    }

    if (status === 'loading') return;

    setAccumulatedData((prev) => {
      const start = pageIndex * pageSize;
      const next = [...prev.slice(0, start), ...pageOriginals];
      return areSamePageData(prev, next) ? prev : next;
    });
  }, [sourceData, pageIndex, pageSize, sortingKey, status, table]);

  const mobileTable = useReactTable({
    data: accumulatedData,
    columns: table.options.columns,
    // Cells may read table meta (e.g. the accounts table's circulation supply).
    meta: table.options.meta,
    getCoreRowModel: getCoreRowModel()
  });

  const currentPageCount = table.getRowModel().rows.length;
  const isEmptyData = checkIfEmptyData(
    isDesktop,
    withControls,
    currentPageCount,
    accumulatedData
  );

  const canLoadMore =
    withControls &&
    !isDesktop &&
    table.getCanNextPage() &&
    status !== 'loading' &&
    status !== 'error';

  React.useEffect(() => {
    if (!canLoadMore || !sentinelRef.current) return;

    const sentinel = sentinelRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && table.getCanNextPage()) {
          table.nextPage();
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canLoadMore, table, pageIndex]);

  if (status === 'error') {
    return fetch?.errorFallback;
  }

  if (status === 'success' && isEmptyData)
    return <EmptyState title={emptyTitle} description={emptyDescription} />;

  const checkphraseReady = status !== 'loading';

  if (!isDesktop) {
    const showInitialLoading =
      status === 'loading' &&
      (withControls ? accumulatedData.length === 0 : currentPageCount === 0);
    const showLoadMoreSkeleton =
      withControls && status === 'loading' && pageIndex > 0;
    const cardsTable = withControls ? mobileTable : table;

    return (
      <CheckphraseReadyProvider ready={checkphraseReady}>
        <div ref={containerRef}>
          {showInitialLoading ? (
            <CardSkeleton cardCount={pageSize} fieldsLength={columnsLength} />
          ) : (
            <DataTableCards
              table={cardsTable}
              customCellProps={customCellProps}
            />
          )}

          {showLoadMoreSkeleton && (
            <CardSkeleton
              className="mt-4"
              cardCount={1}
              fieldsLength={columnsLength}
            />
          )}

          {withControls && table.getCanNextPage() && (
            <div ref={sentinelRef} className="h-px w-full" aria-hidden />
          )}
        </div>
      </CheckphraseReadyProvider>
    );
  }

  return (
    <CheckphraseReadyProvider ready={checkphraseReady}>
      <div ref={containerRef}>
        <div className="overflow-x-auto rounded-none border border-border-subtle">
          <Table ref={tableRef} className="w-max min-w-full">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      onClick={header.column.getToggleSortingHandler()}
                      data-sortable={header.column.getCanSort()}
                      className="data-[sortable=true]:cursor-pointer data-[sortable=true]:hover:text-muted-text"
                    >
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          header.column.columnDef.meta?.header?.className
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}

                        {header.column.getCanSort() && (
                          <SortIndicator
                            direction={header.column.getIsSorted()}
                          />
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {status === 'loading' && (
                <RowSkeleton
                  rowCount={pageSize}
                  columnsLength={columnsLength}
                />
              )}

              {table.getRowModel().rows.map((row) => {
                return (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => {
                      return (
                        <TableCell
                          key={cell.id}
                          className="whitespace-nowrap py-2 [&_a]:whitespace-nowrap [&_a]:break-normal"
                        >
                          {flexRender(cell.column.columnDef.cell, {
                            ...cell.getContext(),
                            ...customCellProps
                          })}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {withControls && <TableControls table={table} tableRef={tableRef} />}
      </div>
    </CheckphraseReadyProvider>
  );
};
