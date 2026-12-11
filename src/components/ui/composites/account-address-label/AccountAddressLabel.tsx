import { Link } from '@tanstack/react-router';

import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  ACCOUNT_TYPE_LABELS,
  type AccountRole
} from '@/constants/account-types';
import {
  type AccountAddressClassification,
  accountAddressType,
  accountRoles
} from '@/utils/classify-account-address';

const ROLE_BADGE_VARIANTS: Record<AccountRole, BadgeProps['variant']> = {
  multisig: 'miner',
  high_security: 'reversible',
  guardian: 'immediate'
};

export interface AccountAddressLabelProps extends AccountAddressClassification {
  /** Known-address names, shown as badges after the roles. */
  tags?: readonly string[];
  /** Makes the Multisig badge a link. */
  multisigHref?: string;
}

export function AccountAddressLabel({
  tags = [],
  multisigHref,
  ...classification
}: AccountAddressLabelProps) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className="font-mono text-[11px] text-muted-text">
        {ACCOUNT_TYPE_LABELS[accountAddressType(classification)]}
      </span>
      {accountRoles(classification).map((role) => {
        const badge = (
          <Badge key={role} variant={ROLE_BADGE_VARIANTS[role]}>
            {ACCOUNT_TYPE_LABELS[role]}
          </Badge>
        );

        return role === 'multisig' && multisigHref ? (
          <Link key={role} to={multisigHref} className="hover:opacity-80">
            {badge}
          </Link>
        ) : (
          badge
        );
      })}
      {tags.map((tag) => (
        <Badge key={tag} variant="neutral">
          {tag}
        </Badge>
      ))}
    </span>
  );
}
