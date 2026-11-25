'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  FileCheck,
  Calendar,
  AlertOctagon,
  Users,
  CreditCard,
  Download,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [recentGrievances, setRecentGrievances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, appsRes, grvRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/applications'),
        fetch('/api/grievances'),
      ]);

      const statsData = await statsRes.json();
      const appsData = await appsRes.json();
      const grvData = await grvRes.json();

      if (statsData.metrics) setStats(statsData.metrics);
      if (appsData.applications) setRecentApplications(appsData.applications.slice(0, 5));
      if (grvData.grievances) setRecentGrievances(grvData.grievances.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!stats) return;
    const reportText = `HAROHALLI INDUSTRIAL ASSOCIATION (HIA)\nEXECUTIVE ADMINISTRATION SUMMARY REPORT\nGenerated on: ${new Date().toLocaleString('en-IN')}\n\n========================================\n1. MEMBERSHIP METRICS\nTotal Member Industries Registered: ${stats.totalMembers}\nActive Enrolled Companies: ${stats.activeMembersCount}\nPending Review Applications: ${stats.pendingApplications}\n\n2. FINANCIAL SUMMARIES (TEST SANDBOX)\nTotal Collections: INR ${stats.totalCollections?.toLocaleString('en-IN')}\nMembership Dues: INR ${stats.totalMembershipFees?.toLocaleString('en-IN')}\nEvent Collections: INR ${stats.totalEventCollections?.toLocaleString('en-IN')}\n\n3. OPERATIONS & GRIEVANCES\nUpcoming Events: ${stats.totalEvents}\nTotal Registered Delegates: ${stats.totalRegistrations}\nOpen Industrial Grievances: ${stats.openGrievances}\nNew Public Inquiries: ${stats.newInquiries}\n========================================\nOfficial Secretariat Control Desk - Harohalli Industrial Association.`;

    const element = document.createElement('a');
    const file = new Blob([reportText], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `HIA_Executive_Report_${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs font-semibold text-slate-600">Gathering association analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Header & Report Download */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200">
            Administrative Control Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-900 mt-1">
            HIA Executive Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time management of member applications, factory directory, events, and utility grievances.
          </p>
        </div>

        <button
          onClick={handleDownloadReport}
          className="px-5 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2 shrink-0"
        >
          <Download className="w-4 h-4 text-lime" />
          Export Executive Report
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500">Total Member Industries</span>
            <p className="text-3xl font-black text-navy-900 mt-1">{stats?.totalMembers || 0}</p>
            <span className="text-[11px] text-emerald-700 font-semibold">{stats?.activeMembersCount} Active Enrolled</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-royal-50 text-royal-700 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500">Pending Applications</span>
            <p className="text-3xl font-black text-amber-600 mt-1">{stats?.pendingApplications || 0}</p>
            <Link href="/admin/applications" className="text-[11px] text-royal-700 font-bold hover:underline">
              Review queue →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500">Open Grievances</span>
            <p className="text-3xl font-black text-red-600 mt-1">{stats?.openGrievances || 0}</p>
            <Link href="/admin/grievances" className="text-[11px] text-royal-700 font-bold hover:underline">
              Escalate to BESCOM →
            </Link>
          </div>
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <AlertOctagon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500">Total Collections</span>
            <p className="text-2xl font-black text-navy-900 font-mono mt-1">
              ₹{(stats?.totalCollections || 0).toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] text-slate-500">Dues + Event Fees</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Two-Column Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Applications Queue */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-navy-900 text-sm flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-royal-700" />
                Pending Membership Applications
              </h3>
              <Link href="/admin/applications" className="text-xs font-bold text-royal-700 hover:underline">
                View All
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center italic">No pending applications.</p>
            ) : (
              <div className="space-y-3">
                {recentApplications.map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono text-[10px] text-slate-400 font-bold block">
                        {app.referenceNo}
                      </span>
                      <strong className="text-xs text-navy-900 block">{app.companyName}</strong>
                      <span className="text-[11px] text-slate-500">{app.representativeName} • {app.phone}</span>
                    </div>
                    <Link
                      href={`/admin/applications#${app.id}`}
                      className="px-3 py-1.5 bg-navy-900 text-white rounded-lg text-xs font-bold hover:bg-royal-900"
                    >
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Industrial Grievances Escalations */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-navy-900 text-sm flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                Active Grievance Tickets
              </h3>
              <Link href="/admin/grievances" className="text-xs font-bold text-royal-700 hover:underline">
                View All
              </Link>
            </div>

            {recentGrievances.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center italic">No open grievances.</p>
            ) : (
              <div className="space-y-3">
                {recentGrievances.map((grv) => (
                  <div
                    key={grv.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-[10px] text-royal-800 font-bold bg-royal-50 px-1.5 py-0.5 rounded">
                          {grv.referenceNo}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold">{grv.category}</span>
                      </div>
                      <strong className="text-xs text-navy-900 block truncate max-w-xs">{grv.subject}</strong>
                      <span className="text-[11px] text-slate-400">{grv.company?.name}</span>
                    </div>
                    <Link
                      href="/admin/grievances"
                      className="px-3 py-1.5 bg-slate-200 text-slate-800 rounded-lg text-xs font-bold hover:bg-slate-300"
                    >
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
