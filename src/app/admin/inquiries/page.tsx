'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Search, CheckCircle2, Clock, Send, X } from 'lucide-react';

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // Response Modal State
  const [selectedInq, setSelectedInq] = useState<any>(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [responding, setResponding] = useState(false);

  useEffect(() => {
    fetchInquiries();
  }, [category]);

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/inquiries?category=${category}`);
      const data = await res.json();
      if (data.inquiries) {
        setInquiries(data.inquiries);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInq) return;
    setResponding(true);

    try {
      const res = await fetch(`/api/inquiries/${selectedInq.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'RESPONDED',
          adminResponse,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert('Response logged and marked as responded!');
        setSelectedInq(null);
        fetchInquiries();
      } else {
        alert(data.error || 'Failed to update inquiry');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setResponding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Contact & Service Inquiries Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review inquiries submitted through the 5 service desks (General, Membership, Events, Business Support, Grievance).
          </p>
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
        >
          <option value="ALL">All Departments</option>
          <option value="General Inquiry">General Inquiry</option>
          <option value="Membership Inquiry">Membership Inquiry</option>
          <option value="Events & Programs">Events & Programs</option>
          <option value="Business Support">Business Support</option>
          <option value="Grievance / Support">Grievance / Support</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading incoming inquiries...</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Inquiry No.</th>
                  <th className="py-3 px-4">Sender Name & Org</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-royal-800">{inq.inquiryNo}</td>
                    <td className="py-3.5 px-4 font-bold text-navy-900">
                      <div>{inq.fullName}</div>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {inq.companyName || 'Visitor'} • {inq.email}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-royal-700 bg-royal-50 px-2 py-0.5 rounded text-[10px]">
                        {inq.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{inq.subject}</td>
                    <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(inq.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inq.status === 'RESPONDED'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {inq.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedInq(inq);
                          setAdminResponse(inq.adminResponse || '');
                        }}
                        className="px-3 py-1.5 bg-navy-900 hover:bg-royal-900 text-white rounded-lg text-xs font-bold"
                      >
                        Respond
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Response Modal */}
      {selectedInq && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setSelectedInq(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 pb-3 border-b border-slate-100">
              <span className="font-mono text-xs font-bold text-royal-700 block mb-1">
                Ref: {selectedInq.inquiryNo} ({selectedInq.category})
              </span>
              <h3 className="text-lg font-black text-navy-900">{selectedInq.subject}</h3>
              <p className="text-xs text-slate-500 mt-1">
                From: {selectedInq.fullName} ({selectedInq.companyName}) • {selectedInq.email} • {selectedInq.phone}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed mb-4 whitespace-pre-line">
              {selectedInq.message}
            </div>

            <form onSubmit={handleSendResponse} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Secretariat Response Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Draft official reply or resolution sent to applicant..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInq(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={responding}
                  className="px-5 py-2 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50"
                >
                  {responding ? 'Logging...' : 'Mark as Responded'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
