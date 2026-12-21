import { notFound } from '@tanstack/react-router';
import * as React from 'react';

import useApiClient from '@/api';
import { useNetwork } from '@/components/common/network-provider/network-provider';
import { RawTransaction } from '@/components/common/raw-transaction/RawTransaction';
import { TransactionNotIndexed } from '@/components/common/transaction-not-indexed/TransactionNotIndexed';
import { AccountAddressCell } from '@/components/ui/composites/account-address-cell/AccountAddressCell';
import { DataList } from '@/components/ui/composites/data-list/DataList';
import { LinkWithCopy } from '@/components/ui/composites/link-with-copy/LinkWithCopy';
import { TextWithCopy } from '@/components/ui/composites/text-with-copy/TextWithCopy';
import { TimestampDisplay } from '@/components/ui/timestamp-display';
import { RESOURCES } from '@/constants/resources';
import { useIndexingStatus } from '@/hooks/use-indexing-status';
import type { ScheduledReversibleTransactionResponse } from '@/schemas';
import { formatMortality } from '@/utils/format-mortality';
import { formatBlockHeight, formatMonetaryValue } from '@/utils/formatter';

export interface ScheduledReversibleTransactionInformationProps {
  txId: string;
}

type ScheduledReversibleTransaction =
  ScheduledReversibleTransactionResponse['scheduledReversibleTransactions'][0];

export const ScheduledReversibleTransactionInformation: React.FC<
  ScheduledReversibleTransactionInformationProps
> = ({ txId }) => {
  const api = useApiClient();
  const { networkName } = useNetwork();
  const { data, loading, error, refetch, startPolling, stopPolling } =
    api.scheduledReversibleTransactions.getByTxId(networkName).useQuery(txId);

  const indexingStatus = useIndexingStatus({
    id: txId,
    loading,
    found: data?.scheduledReversibleTransactions.length === 1,
    startPolling,
    stopPolling
  });

  if (error) throw error;

  if (indexingStatus === 'not-found') throw notFound();

  if (indexingStatus === 'pending') {
    return (
      <TransactionNotIndexed
        hash={txId}
        onCheckNow={() => {
          refetch();
        }}
      />
    );
  }

  const tx = data?.scheduledReversibleTransactions[0];
  const extrinsic = tx?.extrinsic;

  const information: Partial<ScheduledReversibleTransaction>[] = [
    {
      tx_id: tx?.tx_id,
      amount: tx?.amount,
      extrinsic: tx?.extrinsic,
      block: tx?.block,
      timestamp: tx?.timestamp,
      scheduled_at: tx?.scheduled_at,
      from: tx?.from,
      to: tx?.to,
      fee: tx?.fee
    }
  ];

  return (
    <div className="flex flex-col gap-6">
      <DataList<Partial<ScheduledReversibleTransaction>>
        loading={loading}
        data={information}
        fields={[
          {
            label: 'ID',
            key: 'tx_id',
            render: (value) => (
              <TextWithCopy text={value || '-'} className="break-all" />
            )
          },
          {
            label: 'Extrinsic',
            key: 'extrinsic',
            render: (value) => (
              <TextWithCopy
                text={
                  (value as ScheduledReversibleTransaction['extrinsic'])?.id ??
                  '-'
                }
                className="break-all"
              />
            )
          },
          {
            label: 'Block',
            key: 'block',
            render: (value) => (
              <LinkWithCopy
                text={formatBlockHeight(value.height)}
                href={`${RESOURCES.blocks}/${value.height}`}
                className="break-all"
                numeric
              />
            )
          },
          {
            label: 'Timestamp',
            key: 'timestamp',
            render: (value) => <TimestampDisplay timestamp={value as string} />
          },
          {
            label: 'Scheduled At',
            key: 'scheduled_at',
            render: (value) => <TimestampDisplay timestamp={value as string} />
          },
          {
            label: 'From',
            key: 'from',
            render: (value) => (
              <AccountAddressCell
                address={value.id}
                href={`${RESOURCES.accounts}/${value.id}`}
                className="break-all"
              />
            )
          },
          {
            label: 'To',
            key: 'to',
            render: (value) => (
              <AccountAddressCell
                address={value.id}
                href={`${RESOURCES.accounts}/${value.id}`}
                className="break-all"
              />
            )
          },
          {
            label: 'Amount',
            key: 'amount',
            render: (value) => formatMonetaryValue(value)
          },
          {
            label: 'Fee',
            key: 'fee',
            render: (value) => formatMonetaryValue(value)
          },
          ...(extrinsic?.mortality
            ? [
                {
                  label: 'Mortality',
                  key: 'extrinsic' as const,
                  render: () => (
                    <span className="break-normal">
                      {formatMortality(extrinsic)}
                    </span>
                  )
                }
              ]
            : [])
        ]}
      />

      {extrinsic && <RawTransaction extrinsicId={extrinsic.id} />}
    </div>
  );
};
