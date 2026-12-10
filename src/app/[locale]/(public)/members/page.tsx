import React from 'react';
import { getPublicMembersDirectory } from '@/backend/services/memberService';
import MembersDirectoryClient from './MembersDirectoryClient';

export const dynamic = 'force-dynamic';

export default async function MembersDirectoryPage() {
  const initialData = await getPublicMembersDirectory({
    sort: 'membership_asc',
    page: 1,
    limit: 15,
  });

  return <MembersDirectoryClient initialData={initialData} />;
}
