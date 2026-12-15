import { notFound } from '@tanstack/react-router';

import useApiClient from '@/api';
import { TransactionNotIndexed } from '@/components/common/transaction-not-indexed/TransactionNotIndexed';
import { AccountAddressCell } from '@/components/ui/composites/account-address-cell/AccountAddressCell';
import { DataList } from '@/components/ui/composites/data-list/DataList';
import { LinkWithCopy } from '@/components/ui/composites/link-with-copy/LinkWithCopy';
import { TextWithCopy } from '@/components/ui/composites/text-with-copy/TextWithCopy';
import { TimestampDisplay } from '@/components/ui/timestamp-display';
import { RESOURCES } from '@/constants/resources';
import { useIndexingStatus } from '@/hooks/use-indexing-status';
import { formatBlockHeight, formatMonetaryValue } from '@/utils/formatter';

interface WormholeOutputDetailsProps {
  id: string;
}

interface ExtrinsicInfo {
  extrinsic: { id: string } | null;
  totalAmount: string;
  outputCount: number;
  block: { height: number; hash: string };
  timestamp: string;
}

interface ExitOutputInfo {
  label: string;
  amount: string;
  exitAccountId: string;
}

export const WormholeOutputInformation = ({
  id
}: WormholeOutputDetailsProps) => {
  const api = useApiClient();
  const { data, loading, error, refetch, startPolling, stopPolling } =
    api.wormhole.getById().useQuery(id);

  const extrinsic = data?.wormholeExtrinsicById;
  const nullifiers = data?.wormholeNullifiers ?? [];

  const indexingStatus = useIndexingStatus({
    id,
    loading,
    found: !!extrinsic,
    startPolling,
    stopPolling
  });

  if (error) throw error;

  if (indexingStatus === 'not-found') throw notFound();

  if (indexingStatus === 'pending') {
    return (
      <TransactionNotIndexed
        hash={id}
        onCheckNow={() => {
          refetch();
        }}
      />
    );
  }

  const outputs = extrinsic?.outputs ?? [];
  const showExitOutputs = loading || outputs.length > 0;
  const showNullifiers = loading || nullifiers.length > 0;
  const nullifierCount = loading ? 16 : nullifiers.length;

  const extrinsicInfo: Partial<ExtrinsicInfo>[] = [
    {
      extrinsic: extrinsic?.extrinsic,
      totalAmount: extrinsic?.total_amount,
      outputCount: extrinsic?.output_count,
      block: extrinsic?.block,
      timestamp: extrinsic?.timestamp
    }
  ];

  const exitOutputItems: Partial<ExitOutputInfo>[] = loading
    ? [{ label: '', amount: '', exitAccountId: '' }]
    : outputs.map((output, idx) => ({
        label: `Output ${idx + 1} of ${extrinsic!.output_count}`,
        amount: output.amount,
        exitAccountId: output.exitAccount.id
      }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h2 className="section-label text-content">Transaction Details</h2>
        <DataList<Partial<ExtrinsicInfo>>
          loading={loading}
          data={extrinsicInfo}
          fields={[
            {
              label: 'Extrinsic Hash',
              key: 'extrinsic',
              render: (value) =>
                value && (value as ExtrinsicInfo['extrinsic'])?.id ? (
                  <TextWithCopy
                    text={(value as ExtrinsicInfo['extrinsic'])!.id}
                    className="break-all"
                  />
                ) : (
                  <span className="text-muted-text">-</span>
                )
            },
            {
              label: 'Total Amount',
              key: 'totalAmount',
              render: (value) => formatMonetaryValue(value)
            },
            {
              label: 'Exit Outputs',
              key: 'outputCount',
              render: (value) => `${value}`
            },
            {
              label: 'Block',
              key: 'block',
              render: (value) => (
                <LinkWithCopy
                  href={`${RESOURCES.blocks}/${(value as ExtrinsicInfo['block']).height}`}
                  text={formatBlockHeight(
                    (value as ExtrinsicInfo['block']).height
                  )}
                  numeric
                />
              )
            },
            {
              label: 'Timestamp',
              key: 'timestamp',
              render: (value) => (
                <TimestampDisplay timestamp={value as string} />
              )
            }
          ]}
        />
      </div>

      {showExitOutputs && (
        <div className="flex flex-col gap-3">
          <h2 className="section-label text-content">Exit Outputs</h2>
          <div className="flex flex-col gap-4">
            {exitOutputItems.map((item, idx) => (
              <DataList<Partial<ExitOutputInfo>>
                key={loading ? 'loading' : outputs[idx]!.id}
                loading={loading}
                data={[item]}
                fields={[
                  {
                    label: loading
                      ? 'Output'
                      : (item.label as string) || `Output ${idx + 1}`,
                    key: 'amount',
                    render: (value) => formatMonetaryValue(value)
                  },
                  {
                    label: 'Exit Account',
                    key: 'exitAccountId',
                    render: (value) => (
                      <AccountAddressCell
                        address={value as string}
                        href={`${RESOURCES.accounts}/${value}`}
                        truncate={false}
                      />
                    )
                  }
                ]}
              />
            ))}
          </div>
        </div>
      )}

      {showNullifiers && (
        <div className="flex flex-col gap-3">
          <h2 className="section-label text-content">Nullifiers</h2>
          <p className="text-[13px] text-muted-text">
            {nullifierCount} nullifier
            {nullifierCount !== 1 ? 's' : ''} consumed by this proof
            verification. Each corresponds to a spent wormhole deposit.
          </p>
          <div className="flex flex-col gap-4">
            {(loading
              ? Array.from({ length: 16 }, (_, idx) => ({
                  idx,
                  nullifier: '',
                  nullifier_hash: ''
                }))
              : nullifiers.map(
                  (
                    n: { nullifier: string; nullifier_hash: string },
                    idx: number
                  ) => ({ ...n, idx })
                )
            ).map(({ idx, nullifier, nullifier_hash }) => (
              <DataList
                key={idx}
                loading={loading}
                data={[{ nullifier, nullifier_hash }]}
                fields={[
                  {
                    label: `Nullifier ${idx + 1}`,
                    key: 'nullifier',
                    render: (value) => (
                      <TextWithCopy
                        text={value as string}
                        className="break-all font-mono text-[12px]"
                      />
                    )
                  },
                  {
                    label: 'Hash (blake3)',
                    key: 'nullifier_hash',
                    render: (value) => (
                      <span className="break-all font-mono text-[12px] text-muted-text">
                        {value as string}
                      </span>
                    )
                  }
                ]}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
