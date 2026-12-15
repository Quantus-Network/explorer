import { notFound } from '@tanstack/react-router';
import * as React from 'react';

import useApiClient from '@/api';
import { ContentContainer } from '@/components/ui/content-container';
import { SectionContainer } from '@/components/ui/section-container';
import { useCirculationSupply } from '@/hooks/use-circulation-supply';
import { isUnknownAccountNotFound } from '@/utils/is-unknown-account-not-found';

import { AccountInformation } from './account-information/AccountInformation';
import { AccountDataTabs } from './AccountDataTabs';

interface Props {
  id: string;
}

export const AccountDetails: React.FC<Props> = ({ id }) => {
  const api = useApiClient();
  const query = api.accounts.getById().useQuery(id);
  const { loading, data } = query;
  const supply = useCirculationSupply();

  if (
    isUnknownAccountNotFound({
      loading,
      account: data?.account,
      accountId: id
    })
  ) {
    throw notFound();
  }

  return (
    <SectionContainer>
      <ContentContainer className="flex flex-col gap-6">
        <h1 className="page-title">Account</h1>

        <AccountInformation accountId={id} query={query} supply={supply} />

        <AccountDataTabs
          accountId={id}
          loading={loading}
          hasMinedBlocks={data?.account?.has_mined_blocks ?? false}
          totalMinedBlocks={data?.accountStats?.total_mined_blocks ?? 0}
        />
      </ContentContainer>
    </SectionContainer>
  );
};
