import { Check, ChevronDown, Copy } from 'lucide-react';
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

const COPIED_MS = 1600;

const CopyRawButton: React.FC<{ hex: string }> = ({ hex }) => {
  const [, copy] = useCopyToClipboard();
  const [copiedAt, setCopiedAt] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (copiedAt === null) return undefined;
    const timer = setTimeout(() => setCopiedAt(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copiedAt]);

  const copyRaw = () =>
    copy(hex).then((copied) => {
      if (copied) {
        setCopiedAt(Date.now());
        toast.success('Raw transaction copied!');
      } else {
        setCopiedAt(null);
        toast.error('Failed to copy!');
      }
    });

  return (
    <button
      type="button"
      onClick={copyRaw}
      className="flex shrink-0 cursor-pointer items-center gap-2 border-l border-border-subtle px-5 font-mono text-[12px] text-muted-text hover:text-content focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
    >
      {copiedAt === null ? (
        <Copy className="size-3.5" />
      ) : (
        <Check className="size-3.5 text-sage" />
      )}
      <span className="sr-only sm:not-sr-only">
        {copiedAt === null ? 'Copy' : 'Copied'}
      </span>
    </button>
  );
};

/** Foldable raw bytes of an extrinsic, fetched only once it is opened. */
export const RawTransaction: React.FC<RawTransactionProps> = ({
  extrinsicId
}) => {
  const { networkName } = useNetwork();
  const [open, setOpen] = React.useState(false);
  const contentId = React.useId();
  const api = useApiClient();
  const { data, loading, error, refetch } = api.extrinsics
    .getRaw()
    .useQuery(extrinsicId, { skip: !open, notifyOnNetworkStatusChange: true });

  if (!hasExtrinsicRaw(networkName)) return null;

  const raw = open && !loading && !error ? data?.extrinsic?.raw : undefined;
  const hex = raw ? byteaToHex(raw) : undefined;

  const renderContent = () => {
    if (hex) {
      return (
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap break-all px-5 py-3.5 font-mono text-xs leading-[18px] text-muted-text">
          {hex}
        </pre>
      );
    }

    if (loading) {
      return (
        <div className="px-5 py-3">
          <Skeleton className="h-24" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center gap-3 px-5 py-3">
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

    return (
      <div className="px-5 py-3">
        <InlineFetchError error="The indexer has no raw bytes for this transaction" />
      </div>
    );
  };

  return (
    <div className="border border-border-subtle bg-surface">
      <div className="flex min-h-11 items-stretch">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 whitespace-nowrap px-5 font-mono text-[12px] text-muted-text hover:text-content focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <ChevronDown
            className={cn(
              'size-3.5 shrink-0 transition-transform',
              open && 'rotate-180'
            )}
          />
          Raw transaction
          {hex && (
            <span className="text-[11px]">
              · {((hex.length - 2) / 2).toLocaleString()} bytes
            </span>
          )}
        </button>

        {hex && <CopyRawButton hex={hex} />}
      </div>

      <div id={contentId} hidden={!open}>
        {open && (
          <div className="border-t border-border-subtle">{renderContent()}</div>
        )}
      </div>
    </div>
  );
};
