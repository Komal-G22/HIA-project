'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  MessageSquare,
  ShieldCheck,
  X,
  Send,
} from 'lucide-react';

export default function MemberGrievancesPage() {
  const [grievances, setGrievances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Grievance Modal
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [category, setCategory] = useState('Power & Energy');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentFileName, setAttachmentFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<any>(null);

  const categories = [
    'Power & Energy',
    'Water Supply & Effluent',
    'Roads & Transportation',
    'Drainage & Waste',
    'Regulatory & Compliance',
    'Industrial Security',
    'Other',
  ];

  useEffect(() => {
    fetchGrievances();
  }, []);

  const fetchGrievances = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/grievances');
      const data = await res.json();
      if (data.grievances) {
        setGrievances(data.grievances);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLodgeGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          subject,
          description,
          attachmentUrl: attachmentFileName ? `/uploads/${attachmentFileName}` : null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSubmitSuccess(data);
        fetchGrievances();
      } else {
        alert(data.error || 'Failed to submit grievance');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUBMITTED':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'UNDER_REVIEW':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'ASSIGNED':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'IN_PROGRESS':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'RESOLVED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'CLOSED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Infrastructure & Utility Escalation Desk
            </span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Industrial Grievance Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Lodge and track industrial service complaints regarding BESCOM power, KIADB roads, drainage, water, and statutory liaison.
          </p>
        </div>

        <button
          onClick={() => {
            setSubmitSuccess(null);
            setSubject('');
            setDescription('');
            setNewModalOpen(true);
          }}
          className="px-5 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4 text-lime" />
          Lodge New Grievance
        </button>
      </div>

      {/* Grievances List */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading grievances history...</p>
        </div>
      ) : grievances.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy-900 mb-1">No Open Grievances</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
            Your enterprise has not registered any active infrastructure or compliance grievances.
          </p>
          <button
            onClick={() => setNewModalOpen(true)}
            className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold"
          >
            Report an Industrial Issue
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {grievances.map((grv) => (
            <div
              key={grv.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200">
                    {grv.referenceNo}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Category: <strong>{grv.category}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    Lodged: {new Date(grv.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadge(grv.status)}`}>
                    {grv.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-navy-900 text-base mb-2">{grv.subject}</h3>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {grv.description}
                </p>
              </div>

              {/* Secretariat Assignment & Response */}
              {(grv.assignedTo || grv.adminResponse) && (
                <div className="p-4 rounded-xl bg-lightBlue-50 border border-lightBlue-200 text-xs text-navy-900 space-y-2">
                  {grv.assignedTo && (
                    <div className="flex items-center gap-1.5 font-semibold text-royal-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-royal-700" />
                      <span>Assigned Officer / Desk: <strong>{grv.assignedTo}</strong></span>
                    </div>
                  )}
                  {grv.adminResponse && (
                    <div className="pt-2 border-t border-lightBlue-200/60">
                      <strong className="block text-royal-900 mb-0.5">Secretariat Action & Resolution Note:</strong>
                      <p className="text-slate-700 leading-relaxed">{grv.adminResponse}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* NEW GRIEVANCE MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setNewModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {submitSuccess ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">Grievance Lodged!</h3>
                <p className="text-xs text-slate-600 mb-4">
                  Your grievance has been assigned to the HIA Infrastructure Review Committee. Reference No:
                </p>
                <div className="font-mono text-base font-bold text-royal-800 bg-slate-100 p-3 rounded-xl mb-6">
                  {submitSuccess.referenceNo}
                </div>
                <button
                  onClick={() => setNewModalOpen(false)}
                  className="px-6 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold"
                >
                  Close & View Status
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-bold text-navy-900 mb-1">
                  Lodge Industrial Grievance
                </h3>
                <p className="text-xs text-slate-500 mb-5">
                  Issues are directly escalated by the HIA Secretariat to BESCOM, KIADB, or Police authorities.
                </p>

                <form onSubmit={handleLodgeGrievance} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Grievance Category *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Subject / Issue Summary *</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. 11kV Feeder Tripping in Sector B during Day Shift"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Description *</label>
                    <textarea
                      required
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Specify dates, exact location/plot, feeder number, machine impact, or previous complaints..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Optional Photo / Meter Log Attachment</label>
                    <input
                      type="file"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setAttachmentFileName(e.target.files[0].name);
                        }
                      }}
                      className="text-xs text-slate-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setNewModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {submitting ? 'Submitting...' : 'Lodge Grievance'}
                      <Send className="w-3.5 h-3.5 text-lime" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
