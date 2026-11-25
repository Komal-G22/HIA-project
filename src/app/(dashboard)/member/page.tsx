'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  CreditCard,
  AlertOctagon,
  Users,
  Briefcase,
  FileText,
  ShieldCheck,
  Clock,
  ArrowRight,
  Bell,
  CheckCircle2,
} from 'lucide-react';

export default function MemberDashboardOverview() {
  const [session, setSession] = useState<any>(null);
  const [stats, setStats] = useState({
    eventsCount: 0,
    grievancesCount: 0,
    inquiriesCount: 0,
    opportunitiesCount: 0,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();
      if (authData.user) {
        setSession(authData.user);
      }

      // Fetch member specific counts
      const [grvRes, netRes, eventRes, opportunityRes] = await Promise.all([
        fetch('/api/grievances'),
        fetch('/api/networking?tab=inbox'),
        fetch('/api/events'),
        fetch('/api/opportunities'),
      ]);

      const grvData = await grvRes.json();
      const netData = await netRes.json();
      const eventData = await eventRes.json();
      const opportunityData = await opportunityRes.json();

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
        opportunitiesCount: opportunityData.opportunities?.length || 0,
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. WELCOME BANNER WITH MEMBERSHIP VALIDITY */}
      <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-royal-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg border-l-4 border-lime">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold text-navy-900 bg-lime px-2.5 py-0.5 rounded shadow">
                {session?.membershipNo || 'HIA-2026-MEMBER'}
              </span>
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                Status: ACTIVE MEMBER
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              Welcome, {session?.companyName || 'Member Enterprise'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Authorized Representative: <strong>{session?.name}</strong>
            </p>
          </div>

          <div className="bg-navy-900/80 p-4 rounded-xl border border-navy-700 text-xs shrink-0">
            <div className="text-slate-400 font-medium mb-1">Membership Validity</div>
            <div className="text-base font-bold text-white font-mono">Valid through 31-Mar-2028</div>
            <span className="text-[10px] text-lime font-semibold">Auto-Renewal Eligible</span>
          </div>
        </div>
      </div>

      {/* 2. QUICK STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/member/events"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm card-hover-effect flex items-center justify-between"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Event Registrations</span>
            <p className="text-2xl font-black text-navy-900 mt-1">{stats.eventsCount}</p>
            <span className="text-[11px] text-royal-700 font-bold mt-1 inline-block">View passes →</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-royal-50 text-royal-700 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </Link>

        <Link
          href="/member/grievances"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm card-hover-effect flex items-center justify-between"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Open Grievances</span>
            <p className="text-2xl font-black text-navy-900 mt-1">{stats.grievancesCount}</p>
            <span className="text-[11px] text-amber-700 font-bold mt-1 inline-block">Track resolution →</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <AlertOctagon className="w-6 h-6" />
          </div>
        </Link>

        <Link
          href="/member/networking"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm card-hover-effect flex items-center justify-between"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">B2B Inquiries</span>
            <p className="text-2xl font-black text-navy-900 mt-1">{stats.inquiriesCount}</p>
            <span className="text-[11px] text-lime-dark font-bold mt-1 inline-block">Networking inbox →</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </Link>

        <Link
          href="/member/payments"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm card-hover-effect flex items-center justify-between"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Dues & Receipts</span>
            <p className="text-2xl font-black text-navy-900 mt-1">Paid</p>
            <span className="text-[11px] text-royal-700 font-bold mt-1 inline-block">Download invoices →</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-navy-900 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </Link>
      </div>

      {/* 3. CORE MEMBER ACTIONS & SHORTCUTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Quick Actions */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-navy-900 pb-2 border-b border-slate-100">
            Frequently Used Member Services
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <Link
              href="/member/grievances"
              className="p-3.5 rounded-xl border border-slate-200 hover:border-royal-700 hover:bg-royal-50/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-2 font-bold text-navy-900">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                Lodge Industrial Grievance
              </div>
              <p className="text-slate-500 text-[11px]">Report BESCOM power tripping, KIADB road issues, or water supply delays.</p>
            </Link>

            <Link
              href="/member/networking?tab=partners"
              className="p-3.5 rounded-xl border border-slate-200 hover:border-royal-700 hover:bg-royal-50/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-2 font-bold text-navy-900">
                <Users className="w-4 h-4 text-royal-700" />
                Discover B2B Partners
              </div>
              <p className="text-slate-500 text-[11px]">Send RFQs, explore CNC machine capacity, and collaborate with local peers.</p>
            </Link>

            <Link
              href="/member/opportunities"
              className="p-3.5 rounded-xl border border-slate-200 hover:border-royal-700 hover:bg-royal-50/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-2 font-bold text-navy-900">
                <Briefcase className="w-4 h-4 text-lime-dark" />
                Publish Job Vacancy
              </div>
              <p className="text-slate-500 text-[11px]">Post technician, operator, or engineer openings to the HIA Opportunities portal.</p>
            </Link>

            <Link
              href="/member/resources"
              className="p-3.5 rounded-xl border border-slate-200 hover:border-royal-700 hover:bg-royal-50/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center gap-2 mb-2 font-bold text-navy-900">
                <FileText className="w-4 h-4 text-blue-600" />
                Confidential Resources
              </div>
              <p className="text-slate-500 text-[11px]">Download annual infrastructure audits and confidential CETP agreements.</p>
            </Link>
          </div>
        </div>

        {/* Right: Company Directory Profile Snapshot */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-navy-900 pb-2 border-b border-slate-100 flex items-center justify-between">
              <span>Public Directory Profile</span>
              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                ✓ Publicly Listed
              </span>
            </h3>
            <p className="text-xs text-slate-600 my-4 leading-relaxed">
              Your company profile is published in the HIA Members Directory. Potential clients and buyers can discover your products and send direct inquiries.
            </p>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
              <div><strong>Company:</strong> {session?.companyName || 'ABC Manufacturing'}</div>
              <div><strong>Membership No:</strong> {session?.membershipNo || 'HIA-2026-0012'}</div>
              <div><strong>Status:</strong> Active in Directory</div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <Link
              href={`/members/${session?.companyId || ''}`}
              className="text-xs font-bold text-royal-700 hover:underline flex items-center gap-1"
            >
              View Public Listing <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/member/profile"
              className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold hover:bg-royal-900"
            >
              Request Profile Update
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
