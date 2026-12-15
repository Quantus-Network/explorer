import { Button } from '@/components/ui/button';
import { TextWithCopy } from '@/components/ui/composites/text-with-copy/TextWithCopy';
import { DATA_POOL_INTERVAL } from '@/constants/data-pool-interval';

export interface TransactionNotIndexedProps {
  hash: string;
  onCheckNow: () => void;
}

/** Shown while a well-formed transaction hash is not on the indexer yet. */
export function TransactionNotIndexed({
  hash,
  onCheckNow
}: TransactionNotIndexedProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-4 border border-border-strong bg-surface p-6"
    >
      <div className="flex flex-col gap-1.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-text">
          Pending
        </p>
        <h2 className="text-lg font-medium">Not indexed yet</h2>
        <p className="text-[13px] leading-relaxed text-muted-text">
          The explorer has no record of this transaction yet. If you just
          submitted it, it will appear here once its block is indexed. This page
          checks again every {DATA_POOL_INTERVAL / 1000} seconds. If it never
          appears, check that the hash is correct.
        </p>
      </div>

      <TextWithCopy
        text={hash}
        className="break-all font-mono text-[12px] text-muted-text-2"
      />

      <Button
        type="button"
        variant="outline"
        className="rounded-none"
        onClick={onCheckNow}
      >
        Check now
      </Button>
    </div>
  );
}
