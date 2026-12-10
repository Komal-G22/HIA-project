'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import CompanyProfileHeader, { type CompanyProfile, type ProfileTab } from './CompanyProfileHeader';
import CompanyProfileEditor from './CompanyProfileEditor';

type MemberCompanyState = {
  company: CompanyProfile | null;
  canEdit: boolean;
  loading: boolean;
  openEditor: () => void;
};

const MemberCompanyContext = createContext<MemberCompanyState>({
  company: null,
  canEdit: false,
  loading: true,
  openEditor: () => undefined,
});

export const useMemberCompany = () => useContext(MemberCompanyContext);

export const MEMBER_TABS: ProfileTab[] = [
  { label: 'Overview', href: '/member' },
  { label: 'Company Profile', href: '/member/profile' },
  { label: 'Event Registrations', href: '/member/events' },
  { label: 'Payment History', href: '/member/payments' },
  { label: 'Industrial Grievances', href: '/member/grievances' },
  { label: 'Member Networking (B2B)', href: '/member/networking' },
  { label: 'Jobs & Applications', href: '/member/opportunities' },
  { label: 'Member Resources', href: '/member/resources' },
];

/**
 * Loads the signed-in member's own company and shows the Naukri-style company
 * header with section tabs above every member page.
 */
export function MemberCompanyProvider({
  companyId,
  children,
}: {
  companyId: string | null | undefined;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(Boolean(companyId));
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    if (!companyId) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/members/${encodeURIComponent(companyId)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.company) {
        setCompany(data.company);
        setCanEdit(Boolean(data.canEdit));
      }
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeHref =
    MEMBER_TABS.slice()
      .sort((a, b) => b.href.length - a.href.length)
      .find((tab) => pathname === tab.href || pathname?.startsWith(`${tab.href}/`))?.href ?? '/member';

  return (
    <MemberCompanyContext.Provider value={{ company, canEdit, loading, openEditor: () => setEditing(true) }}>
      {company && (
        <div className="mb-6">
          <CompanyProfileHeader
            company={company}
            canEdit={canEdit}
            onEdit={() => setEditing(true)}
            tabs={MEMBER_TABS}
            activeHref={activeHref}
          />
        </div>
      )}
      {children}
      {editing && company && (
        <CompanyProfileEditor
          company={company}
          onClose={() => setEditing(false)}
          onSaved={(updated) => setCompany(updated)}
        />
      )}
    </MemberCompanyContext.Provider>
  );
}
