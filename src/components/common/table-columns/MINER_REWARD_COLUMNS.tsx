import { createColumnHelper } from '@tanstack/react-table';

import { AccountAddressCell } from '@/components/ui/composites/account-address-cell/AccountAddressCell';
import { LinkWithCopy } from '@/components/ui/composites/link-with-copy/LinkWithCopy';
import { TimestampDisplay } from '@/components/ui/timestamp-display';
import { RESOURCES } from '@/constants/resources';
import type { MinerReward } from '@/schemas';
import {
  formatBlockHeight,
  formatMonetaryValue,
  formatTxAddress
} from '@/utils/formatter';

const columnHelper = createColumnHelper<MinerReward>();

export const MINER_REWARD_COLUMNS = [
  columnHelper.accessor('block.hash', {
    id: 'block_hash',
    header: 'Hash',
    cell: (props) => (
      <LinkWithCopy
        href={`${RESOURCES.minerRewards}/${props.getValue()}`}
        text={formatTxAddress(props.getValue() ?? '-')}
      />
    ),
    enableSorting: false
  }),
  columnHelper.accessor('block.height', {
    id: 'block_height',
    header: 'Block',
    cell: (props) => (
      <LinkWithCopy
        href={`${RESOURCES.blocks}/${props.getValue()}`}
        text={formatBlockHeight(props.getValue())}
        numeric
      />
    ),
    enableSorting: false
  }),
  columnHelper.accessor('miner.id', {
    id: 'miner',
    header: 'Mined by',
    cell: (props) => (
      <AccountAddressCell
        address={props.getValue()}
        href={`${RESOURCES.accounts}/${props.getValue()}`}
        truncate={false}
      />
    ),
    enableSorting: false
  }),
  columnHelper.accessor('reward', {
    id: 'reward',
    header: 'Reward',
    cell: (props) => formatMonetaryValue(props.getValue()),
    enableSorting: true
  }),
  columnHelper.accessor('timestamp', {
    id: 'timestamp',
    header: 'Timestamp',
    cell: (props) => <TimestampDisplay timestamp={props.getValue()} />,
    enableSorting: true
  })
];

/** The account page is already scoped to one miner, so "Mined by" is omitted. */
export const ACCOUNT_MINER_REWARD_COLUMNS = MINER_REWARD_COLUMNS.filter(
  (column) => column.id !== 'miner'
);
