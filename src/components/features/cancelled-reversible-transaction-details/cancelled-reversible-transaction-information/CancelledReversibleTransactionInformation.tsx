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
import type { CancelledReversibleTransactionResponse } from '@/schemas';
import { formatMortality } from '@/utils/format-mortality';
import { formatBlockHeight, formatMonetaryValue } from '@/utils/formatter';

export interface CancelledReversibleTransactionInformationProps {
  txId: string;
}

type CancelledReversibleTransaction =
  CancelledReversibleTransactionResponse['cancelledReversibleTransactions'][0];

export const CancelledReversibleTransactionInformation: React.FC<
  CancelledReversibleTransactionInformationProps
> = ({ txId }) => {
  const api = useApiClient();
  const { networkName } = useNetwork();
  const { data, loading, error, refetch, startPolling, stopPolling } =
    api.cancelledReversibleTransactions.getByTxId(networkName).useQuery(txId);

  const indexingStatus = useIndexingStatus({
    id: txId,
    loading,
    found: data?.cancelledReversibleTransactions.length === 1,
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

  const tx = data?.cancelledReversibleTransactions[0];
  const extrinsic = tx?.extrinsic;

  const information: Partial<CancelledReversibleTransaction>[] = [
    {
      tx_id: tx?.tx_id,
      block: tx?.block,
      timestamp: tx?.timestamp,
      cancelledBy: tx?.cancelledBy,
      extrinsic: tx?.extrinsic,
      scheduledTransfer: tx?.scheduledTransfer
    }
  ];

  return (
    <div className="flex flex-col gap-6">
      <DataList<Partial<CancelledReversibleTransaction>>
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
            label: 'Extrinsic Hash',
            key: 'extrinsic',
            render: (value) => (
              <TextWithCopy text={value.id || '-'} className="break-all" />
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
            label: 'Cancelled By',
            key: 'cancelledBy',
            render: (value) => (
              <AccountAddressCell
                address={value.id}
                href={`${RESOURCES.accounts}/${value.id}`}
                className="break-all"
              />
            )
          },
          {
            label: 'From',
            key: 'scheduledTransfer',
            render: (value) => (
              <AccountAddressCell
                address={value.from.id}
                href={`${RESOURCES.accounts}/${value.from.id}`}
                className="break-all"
              />
            )
          },
          {
            label: 'To',
            key: 'scheduledTransfer',
            render: (value) => (
              <AccountAddressCell
                address={value.to.id}
                href={`${RESOURCES.accounts}/${value.to.id}`}
                className="break-all"
              />
            )
          },
          {
            label: 'Amount',
            key: 'scheduledTransfer',
            render: (value) => formatMonetaryValue(value.amount)
          },
          {
            label: 'Fee',
            key: 'scheduledTransfer',
            render: (value) => formatMonetaryValue(value.fee)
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
