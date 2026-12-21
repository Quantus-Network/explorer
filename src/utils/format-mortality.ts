import type { ExtrinsicMortality } from '@/schemas';

import { formatBlockHeight } from './formatter';

export const formatMortality = (extrinsic: ExtrinsicMortality): string => {
  if (extrinsic.mortality === 'IMMORTAL') return 'Immortal';

  const from = formatBlockHeight(extrinsic.valid_from_block);
  const to = formatBlockHeight(extrinsic.valid_to_block);
  return `Mortal · ${extrinsic.mortality_period.toLocaleString()} blocks (valid from #${from} to #${to})`;
};
