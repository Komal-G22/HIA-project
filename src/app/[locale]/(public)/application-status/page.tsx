'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  FileText,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

function ApplicationStatusContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get('ref') || '';

  const [query, setQuery] = useState(initialRef);
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requiresSignIn, setRequiresSignIn] = useState(false);

  useEffect(() => {
    if (initialRef) {
      searchApplication(initialRef);
    }
  }, [initialRef]);

  const searchApplication = async (refNo: string) => {
    setApplication(null);
    setLoading(true);
    setError('');
    setRequiresSignIn(false);
    try {
      const res = await fetch(`/api/applications/status?ref=${encodeURIComponent(refNo.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setRequiresSignIn(res.status === 401);
        throw new Error(data.error || 'Application not found.');
      }
      setApplication(data.application);
    } catch (err: any) {
      setError(err.message || 'Unable to load application status.');
    } finally {
      setLoading(false);
    }
  };

  // Status badge styling
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING_REVIEW':
        return { label: 'Submitted – Pending Review', color: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'UNDER_REVIEW':
        return { label: 'Under Review by Secretariat', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      case 'MORE_INFO_REQUIRED':
        return { label: 'Additional Information Required', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'APPROVED_AWAITING_PAYMENT':
        return { label: 'Approved – Awaiting Membership Fee Payment', color: 'bg-purple-50 text-purple-800 border-purple-200' };
      case 'PAYMENT_PENDING':
        return { label: 'Payment Pending', color: 'bg-orange-50 text-orange-800 border-orange-200' };
      case 'ACTIVE_MEMBER':
        return { label: 'Active Member (Activated)', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'REJECTED':
        return { label: 'Application Rejected', color: 'bg-red-50 text-red-800 border-red-200' };
      default:
        return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Application Tracker
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              Application Status Tracking
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Sign in with the email used for your application, then search by reference number to review its status.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 w-full">
        {/* Search Input Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm mb-8">
          <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
            Enter Application Reference No.
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. APP-YYYY-XXXX"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-royal-700 bg-white"
              />
            </div>
            <button
              onClick={() => searchApplication(query)}
              disabled={loading || !query.trim()}
              className="px-6 py-3 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Check Status'}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
            <Link href="/auth" className="text-royal-700 font-bold hover:underline">Sign in</Link>
            <Link href="/auth/register" className="text-royal-700 font-bold hover:underline">Create a portal account</Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-8 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
            {requiresSignIn && (
              <span className="ml-auto flex shrink-0 gap-3">
                <Link
                  href={`/auth?redirect=${encodeURIComponent(`/application-status?ref=${query.trim()}`)}`}
                  className="font-bold underline"
                >
                  Sign in
                </Link>
                <Link href="/auth/register" className="font-bold underline">
                  Register
                </Link>
              </span>
            )}
          </div>
        )}

        {/* Application Details Card */}
        {application && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-6 p-8">
            {/* Header / Status Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <span className="font-mono text-xs font-bold text-slate-400 block mb-1">
                  Reference: <span data-no-translate="true">{application.referenceNo}</span>
                </span>
                <h2 className="text-2xl font-black text-navy-900 leading-tight" data-no-translate="true">
                  {application.companyName}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{application.industryType}</p>
              </div>

              <div>
                {(() => {
                  const badge = getStatusBadge(application.status);
                  return (
                    <span
                      className={`inline-block px-3.5 py-1.5 rounded-lg border text-xs font-bold ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Admin Remarks / Decision Notes */}
            {application.adminRemarks && (
              <div className="p-4 rounded-xl bg-lightBlue-50 border border-lightBlue-200 text-xs text-navy-900 leading-relaxed">
                <strong className="block font-bold mb-1 text-royal-900">Secretariat Assessment & Remarks:</strong>
                <span>{application.adminRemarks}</span>
              </div>
            )}

            {/* Payment confirmation and activation remain an administrator workflow. */}
            {application.status === 'APPROVED_AWAITING_PAYMENT' && (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-navy-900 to-royal-900 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div>
                  <span className="bg-lime text-navy-900 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                    Action Required
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1">
                    Your Application is Approved!
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    The Secretariat will provide payment instructions and confirm payment before activating your membership.
                  </p>
                </div>
                <Link
                  href="/contact"
                  className="px-6 py-3 rounded-xl bg-lime hover:bg-lime-light text-navy-900 font-black text-xs transition-colors shadow-md shrink-0"
                >
                  Contact the Secretariat
                </Link>
              </div>
            )}

            {/* ACTIVE MEMBER CELEBRATION */}
            {application.status === 'ACTIVE_MEMBER' && (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">Membership Active & Verified!</h4>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      Your enterprise is officially registered in the HIA Members Directory.
                    </p>
                  </div>
                </div>

                <Link
                  href="/auth"
                  className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-royal-900 text-white text-xs font-bold transition-colors shrink-0"
                >
                  Go to Member Portal
                </Link>
              </div>
            )}

            {/* Details Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 pt-2">
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Plant / Factory Location:</span>
                  <span className="font-semibold text-navy-900" data-no-translate="true">{application.companyAddress}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Authorized Representative:</span>
                  <span className="font-semibold text-navy-900" data-no-translate="true">
                    {application.representativeName} ({application.representativeDesignation})
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Contact Coordinates:</span>
                  <span className="font-semibold text-navy-900">{application.email} • {application.phone}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Application Submitted Date:</span>
                  <span className="font-semibold text-navy-900">
                    {new Date(application.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Registration Reference:</span>
                  <span className="font-semibold text-navy-900">{application.registrationDetails}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Payment Status:</span>
                  <span className="font-bold text-navy-900 uppercase">{application.paymentStatus}</span>
                </div>
              </div>
            </div>

            {/* Submitted Documents List */}
            {application.documents && application.documents.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">
                  Submitted Documents ({application.documents.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {application.documents.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <FileText className="w-4 h-4 text-royal-700 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{doc.fileName}</span>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
                        {doc.docType.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}

export default function ApplicationStatusPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading tracker...</p>
        </div>
      </div>
    }>
      <ApplicationStatusContent />
    </Suspense>
  );
}
