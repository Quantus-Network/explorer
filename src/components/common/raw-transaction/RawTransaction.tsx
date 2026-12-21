import { ChevronDown, Copy } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { useCopyToClipboard } from 'usehooks-ts';

import useApiClient from '@/api';
import { useNetwork } from '@/components/common/network-provider/network-provider';
import { hasExtrinsicRaw } from '@/components/common/network-provider/networks';
import { Button } from '@/components/ui/button';
import { InlineFetchError } from '@/components/ui/composites/fetch-error/FetchError';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface RawTransactionProps {
  extrinsicId: string;
}

/** Postgres bytea text (`\x84…`) as the `0x84…` hex that node RPC calls take. */
const byteaToHex = (bytea: string) => {
  if (!bytea.startsWith('\\x')) {
    throw new Error('Raw transaction is not in bytea hex format');
  }
  return `0x${bytea.slice(2)}`;
};

const RawTransactionContent: React.FC<RawTransactionProps> = ({
  extrinsicId
}) => {
  const api = useApiClient();
  const { data, loading, error, refetch } = api.extrinsics
    .getRaw()
    .useQuery(extrinsicId, { notifyOnNetworkStatusChange: true });
  const [, copy] = useCopyToClipboard();

  if (loading) return <Skeleton className="h-24" />;

  if (error) {
    return (
      <div className="flex items-center gap-3">
        <InlineFetchError error={error} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            // A failed retry is shown through `error`.
            refetch().catch(() => {});
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  const raw = data?.extrinsic?.raw;
  if (!raw) {
    return (
      <InlineFetchError error="The indexer has no raw bytes for this transaction" />
    );
  }

  const hex = byteaToHex(raw);

  const copyRaw = () =>
    copy(hex).then((copied) => {
      if (copied) toast.success('Raw transaction copied!');
      else toast.error('Failed to copy!');
    });

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="outline"
        size="sm"
        className="self-end"
        onClick={copyRaw}
      >
        <Copy />
        Copy
      </Button>
      <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap break-all border border-border-subtle bg-surface-2 p-3 font-mono text-xs text-content">
        {hex}
      </pre>
    </div>
  );
};

/** Foldable raw bytes of an extrinsic, fetched only once it is opened. */
export const RawTransaction: React.FC<RawTransactionProps> = ({
  extrinsicId
}) => {
  const { networkName } = useNetwork();
  const [open, setOpen] = React.useState(false);
  const contentId = React.useId();

  if (!hasExtrinsicRaw(networkName)) return null;

  return (
    <div className="border border-border-subtle bg-surface">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center justify-between px-5 py-3 font-mono text-[12px] text-muted-text hover:text-content focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Raw transaction
        <ChevronDown
          className={cn('size-4 transition-transform', open && 'rotate-180')}
        />
      </button>

      <div id={contentId} hidden={!open}>
        {open && (
          <div className="border-t border-border-subtle px-5 py-3">
            <RawTransactionContent extrinsicId={extrinsicId} />
          </div>
        )}
      </div>
    </div>
  );
};
