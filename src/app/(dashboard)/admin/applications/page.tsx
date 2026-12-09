'use client';

import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Search,
  CheckCircle2,
  XCircle,
  HelpCircle,
  CreditCard,
  FileText,
  Building2,
  Clock,
  Eye,
  AlertCircle,
  X,
  ExternalLink,
} from 'lucide-react';

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // Detail Modal State
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, [selectedStatus]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/applications?status=${selectedStatus}`);
      const data = await res.json();
      if (data.applications) {
        setApplications(data.applications);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedApp) return;
    setProcessing(true);

    try {
      const res = await fetch(`/api/applications/${selectedApp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminRemarks,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message);
        setSelectedApp(null);
        fetchApplications();
      } else {
        alert(data.error || 'Failed to update status');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulatePaymentActivation = async (appId: string) => {
    if (!confirm('Simulate online payment receipt and activate membership?')) return;
    try {
      const res = await fetch(`/api/applications/${appId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'Secretariat Admin Verification',
          transactionRef: `OFFLINE-REC-${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Membership activated! Assigned No: ${data.membershipNo}`);
        fetchApplications();
      } else {
        alert(data.error || 'Activation failed');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Membership Application Review Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review company statutory certificates, issue approvals, generate payment links, and activate official HIA memberships.
          </p>
        </div>

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
        >
          <option value="ALL">All Application Statuses</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="APPROVED_AWAITING_PAYMENT">Approved – Awaiting Payment</option>
          <option value="ACTIVE_MEMBER">Active Members</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Applications Table */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy-900 mb-1">No Applications Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            There are no applications matching the selected status filter.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ref No.</th>
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Representative</th>
                  <th className="py-3 px-4">Sector</th>
                  <th className="py-3 px-4">Docs</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-royal-800">{app.referenceNo}</td>
                    <td className="py-3.5 px-4 font-bold text-navy-900" data-no-translate="true">
                      <div>{app.companyName}</div>
                      <span className="text-[10px] text-slate-400 font-normal">{app.companyAddress}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-navy-900" data-no-translate="true">{app.representativeName}</div>
                      <span className="text-[10px] text-slate-500">{app.email} • {app.phone}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{app.industryType}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                        {app.documents?.length || 0} Files
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {app.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedApp(app);
                          setAdminRemarks(app.adminRemarks || '');
                        }}
                        className="px-3 py-1.5 bg-navy-900 hover:bg-royal-900 text-white rounded-lg text-xs font-bold"
                      >
                        Scrutinize
                      </button>

                      {app.status === 'APPROVED_AWAITING_PAYMENT' && (
                        <button
                          onClick={() => handleSimulatePaymentActivation(app.id)}
                          className="px-2.5 py-1.5 bg-lime hover:bg-lime-light text-navy-900 rounded-lg text-xs font-bold"
                          title="Verify offline payment and activate"
                        >
                          Verify & Activate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* APPLICATION SCRUTINY & APPROVAL MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setSelectedApp(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pb-4 border-b border-slate-100">
              <span className="font-mono text-xs font-bold text-royal-700 block mb-1" data-no-translate="true">
                Ref: {selectedApp.referenceNo}
              </span>
              <h3 className="text-xl font-black text-navy-900" data-no-translate="true">{selectedApp.companyName}</h3>
              <p className="text-xs text-slate-500 mt-1" data-no-translate="true">{selectedApp.companyAddress}</p>
            </div>

            {/* Submitted Information */}
            <div className="space-y-4 text-xs mb-6">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-slate-400 block">Representative:</span>
                  <strong className="text-navy-900" data-no-translate="true">{selectedApp.representativeName} ({selectedApp.representativeDesignation})</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Contact Info:</span>
                  <strong className="text-navy-900">{selectedApp.email} • {selectedApp.phone}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Industry Sector:</span>
                  <strong className="text-navy-900">{selectedApp.industryType}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Statutory Registration:</span>
                  <strong className="text-navy-900">{selectedApp.registrationDetails}</strong>
                </div>
              </div>

              {/* Uploaded Documents List with Preview links */}
              <div>
                <h4 className="font-bold text-navy-900 mb-2 uppercase tracking-wider text-[11px]">
                  Uploaded Statutory Documents ({selectedApp.documents?.length || 0})
                </h4>
                <div className="space-y-2">
                  {selectedApp.documents?.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-royal-700" />
                        <div>
                          <strong className="block text-navy-900">{doc.fileName}</strong>
                          <span className="text-[10px] text-slate-400 uppercase">{doc.docType.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <a
                        href={`/api/applications/documents/${encodeURIComponent(doc.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-royal-700 hover:underline"
                      >
                        Secure download
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Remarks Input */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Secretariat Scrutiny Remarks / Feedback for Applicant
                </label>
                <textarea
                  rows={3}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="e.g. Plot allotment verified with KIADB Harohalli office. Approved for annual membership."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                ></textarea>
              </div>
            </div>

            {/* Approval Action Buttons */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => handleUpdateStatus('REJECTED')}
                disabled={processing}
                className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-bold"
              >
                Reject Application
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('MORE_INFO_REQUIRED')}
                  disabled={processing}
                  className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-xs font-bold"
                >
                  Request More Documents
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('APPROVED_AWAITING_PAYMENT')}
                  disabled={processing}
                  className="px-5 py-2 bg-royal-700 hover:bg-royal-800 text-white rounded-lg text-xs font-bold shadow"
                >
                  Approve & Issue Payment Link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
