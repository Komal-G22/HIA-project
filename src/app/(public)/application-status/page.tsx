'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  CreditCard,
  Building2,
  FileText,
  ShieldCheck,
  X,
  ArrowRight,
  Info,
} from 'lucide-react';

function ApplicationStatusContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get('ref') || '';
  const triggerPay = searchParams.get('pay') === 'true';

  const [query, setQuery] = useState(initialRef);
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Payment Modal State
  const [payModalOpen, setPayModalOpen] = useState(triggerPay);
  const [paymentMethod, setPaymentMethod] = useState('UPI / Net Banking (Sandbox)');
  const [paying, setPaying] = useState(false);
  const [payResult, setPayResult] = useState<any>(null);

  useEffect(() => {
    if (initialRef) {
      searchApplication(initialRef);
    }
  }, [initialRef]);

  const searchApplication = async (refNo: string) => {
    if (!refNo) return;
    setLoading(true);
    setError('');
    setPayResult(null);

    try {
      const res = await fetch(`/api/applications/${encodeURIComponent(refNo.trim())}`);
      const data = await res.json();
      if (res.ok && data.application) {
        setApplication(data.application);
      } else {
        setError(data.error || 'No application found for this reference.');
        setApplication(null);
      }
    } catch {
      setError('Error searching application');
      setApplication(null);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!application) return;
    setPaying(true);

    try {
      const res = await fetch(`/api/applications/${application.id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          transactionRef: `TXN-HIA-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPayResult(data);
        // Refresh application data
        searchApplication(application.referenceNo);
      } else {
        alert(data.error || 'Payment failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error executing transaction');
    } finally {
      setPaying(false);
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
              Live Application Tracker
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              Application Status Tracking
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Enter your Application Reference Number (e.g. APP-2026-1042) to track review progress,
              inspection remarks, and complete membership fee payment.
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
                placeholder="e.g. APP-2026-1042 or APP-2026-1043"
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

          <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-royal-700 shrink-0" />
            <span>Try demo application: <button onClick={() => { setQuery('APP-2026-1042'); searchApplication('APP-2026-1042'); }} className="text-royal-700 font-mono font-bold hover:underline">APP-2026-1042</button> (Approved awaiting payment) or <button onClick={() => { setQuery('APP-2026-1043'); searchApplication('APP-2026-1043'); }} className="text-royal-700 font-mono font-bold hover:underline">APP-2026-1043</button> (Pending review)</span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-8 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Application Details Card */}
        {application && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm space-y-6 p-8">
            {/* Header / Status Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <span className="font-mono text-xs font-bold text-slate-400 block mb-1">
                  Reference: {application.referenceNo}
                </span>
                <h2 className="text-2xl font-black text-navy-900 leading-tight">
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

            {/* ACTION FOR APPROVED - AWAITING PAYMENT (Payment Gateway Integration) */}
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
                    Please complete payment of the Annual Membership Fee (₹{application.membershipFee || 15000}) to generate your official HIA Membership Number.
                  </p>
                </div>

                <button
                  onClick={() => setPayModalOpen(true)}
                  className="px-6 py-3 rounded-xl bg-lime hover:bg-lime-light text-navy-900 font-black text-xs transition-colors shadow-md flex items-center gap-2 shrink-0"
                >
                  <CreditCard className="w-4 h-4" />
                  Pay Membership Fee (₹{application.membershipFee || 15000})
                </button>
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
                  <span className="font-semibold text-navy-900">{application.companyAddress}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-400 block mb-0.5">Authorized Representative:</span>
                  <span className="font-semibold text-navy-900">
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

      {/* PAYMENT GATEWAY MODAL (Sandbox integration) */}
      {payModalOpen && application && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setPayModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {payResult ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">Payment Verified!</h3>
                <p className="text-xs text-slate-600 mb-4">
                  Welcome to Harohalli Industrial Association. Your company is now an Active Member.
                </p>
                <div className="p-4 rounded-xl bg-slate-100 font-mono text-sm font-bold text-royal-800 mb-6">
                  Membership No: {payResult.membershipNo}
                </div>
                <Link
                  href="/auth"
                  className="w-full py-3 bg-navy-900 text-white rounded-xl text-xs font-bold block"
                >
                  Proceed to Member Portal Login
                </Link>
              </div>
            ) : (
              <div>
                <div className="mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-50 px-2 py-0.5 rounded">
                    Secure Payment Gateway (Sandbox Mode)
                  </span>
                  <h3 className="text-xl font-black text-navy-900 mt-1">
                    Annual Membership Fee
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Entity: <strong className="text-navy-900">{application.companyName}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-6 text-xs text-slate-700 space-y-2">
                  <div className="flex justify-between">
                    <span>Annual Membership Dues:</span>
                    <strong className="font-mono">₹{application.membershipFee || 15000}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (Statutory Exempt):</span>
                    <strong className="font-mono">₹0</strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-black text-navy-900">
                    <span>Total Amount Payable:</span>
                    <span className="font-mono">₹{application.membershipFee || 15000}</span>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <label className="block text-xs font-bold text-slate-700">Select Test Payment Mode</label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-royal-200 bg-royal-50/50 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="paymode"
                      defaultChecked
                      onChange={() => setPaymentMethod('HDFC Corporate Net Banking (Sandbox)')}
                    />
                    <span className="font-semibold text-navy-900">Corporate Net Banking / NEFT Simulation</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="paymode"
                      onChange={() => setPaymentMethod('Corporate UPI Gateway (Sandbox)')}
                    />
                    <span className="font-semibold text-slate-700">UPI / QR Code Simulation</span>
                  </label>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleProcessPayment}
                    className="px-6 py-2.5 bg-lime hover:bg-lime-light text-navy-900 font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-2"
                  >
                    {paying ? 'Verifying Transaction...' : `Pay ₹${application.membershipFee || 15000} & Activate`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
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
