'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CreditCard,
  AlertOctagon,
  Users,
  Briefcase,
  FileText,
  ExternalLink,
  ShieldCheck,
  EyeOff,
} from 'lucide-react';
import CompanyOverview from '@/frontend/components/company/CompanyOverview';
import { useMemberCompany } from '@/frontend/components/company/MemberCompanyContext';
import LoadingSpinner from '@/frontend/components/common/LoadingSpinner';

export default function MemberDashboardOverview() {
  const { company, canEdit, loading, openEditor } = useMemberCompany();
  const [stats, setStats] = useState({
    eventsCount: 0,
    grievancesCount: 0,
    inquiriesCount: 0,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();

      const [grvRes, netRes, eventRes] = await Promise.all([
        fetch('/api/grievances'),
        fetch('/api/networking?tab=inbox'),
        fetch('/api/events'),
      ]);

      const grvData = await grvRes.json();
      const netData = await netRes.json();
      const eventData = await eventRes.json();

      const registeredEvents = authData.user?.companyId
        ? (eventData.events || []).filter((event: any) =>
            event.registrations?.some((registration: any) =>
              registration.company?.id === authData.user.companyId
            )
          ).length
        : 0;

      setStats({
        eventsCount: registeredEvents,
        grievancesCount: grvData.grievances ? grvData.grievances.length : 0,
        inquiriesCount: netData.data?.inbox ? netData.data.inbox.length : 0,
      });
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" label="Loading company profile..." />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No company is linked to this account yet. Please contact the HIA Secretariat.
      </div>
    );
  }

  const activity = [
    { href: '/member/events', label: 'Event registrations', value: stats.eventsCount, icon: Calendar, color: 'text-royal-700' },
    { href: '/member/grievances', label: 'Grievances raised', value: stats.grievancesCount, icon: AlertOctagon, color: 'text-amber-600' },
    { href: '/member/networking', label: 'B2B inquiries', value: stats.inquiriesCount, icon: Users, color: 'text-emerald-600' },
  ];

  const validUntil = company.validUntil ? new Date(company.validUntil) : null;
  const isListed = company.isPublic !== false && company.status === 'ACTIVE';

  const aside = (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-navy-900">Membership</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Status</dt>
            <dd className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              {company.status === 'ACTIVE' ? 'Active' : company.status}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Valid until</dt>
            <dd className="font-semibold text-navy-900">
              {validUntil
                ? validUntil.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                : 'Contact Secretariat'}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Members directory</dt>
            <dd className={`inline-flex items-center gap-1 font-semibold ${isListed ? 'text-emerald-700' : 'text-slate-500'}`}>
              {isListed ? 'Publicly listed' : (
                <>
                  <EyeOff className="h-4 w-4" /> Not listed yet
                </>
              )}
            </dd>
          </div>
        </dl>
        {!isListed && (
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            Complete your profile, then ask the HIA Secretariat to list it in the public Members Directory.
          </p>
        )}
        <Link
          href={`/members/${company.id}`}
          className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-royal-700 hover:underline"
        >
          View public profile <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-navy-900">Quick actions</h2>
        <ul className="space-y-1 text-sm">
          {[
            { href: '/member/grievances', label: 'Raise an industrial grievance', icon: AlertOctagon },
            { href: '/member/networking?tab=partners', label: 'Find B2B partners', icon: Users },
            { href: '/member/opportunities', label: 'Post a job opening', icon: Briefcase },
            { href: '/member/payments', label: 'Payment history', icon: CreditCard },
            { href: '/member/resources', label: 'Member resources', icon: FileText },
          ].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex items-center gap-2 rounded-lg px-2 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-royal-700"
              >
                <Icon className="h-4 w-4 text-slate-400" /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {activity.map(({ href, label, value, icon: Icon, color }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm hover:border-royal-300"
          >
            <div>
              <p className="text-2xl font-black text-navy-900">{value}</p>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
            </div>
            <Icon className={`h-6 w-6 ${color}`} />
          </Link>
        ))}
      </div>

      <CompanyOverview company={company} canEdit={canEdit} onEdit={openEditor} aside={aside} />
    </div>
  );
}
