'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  User,
  X,
  Send,
  Building2,
} from 'lucide-react';

export default function AdminGrievancesPage() {
  const [grievances, setGrievances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [selectedGrv, setSelectedGrv] = useState<any>(null);
  const [status, setStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [adminResponse, setAdminResponse] = useState('');
  const [saving, setSaving] = useState(false);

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

  const handleUpdateGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrv) return;
    setSaving(true);

    try {
      const res = await fetch(`/api/grievances/${selectedGrv.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          assignedTo,
          adminNotes,
          adminResponse,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert('Grievance status and response updated successfully!');
        setSelectedGrv(null);
        fetchGrievances();
      } else {
        alert(data.error || 'Update failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 leading-tight">
          Industrial Grievance Redressal Desk
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Escalate power feeder disruptions to BESCOM, road & drainage repairs to KIADB, and pollution compliance issues.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading grievance tickets...</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ref No.</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grievances.map((grv) => (
                  <tr key={grv.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-royal-800">{grv.referenceNo}</td>
                    <td className="py-3.5 px-4 font-bold text-navy-900">
                      <div>{grv.company?.name}</div>
                      <span className="text-[10px] text-slate-400 font-normal">{grv.user?.name}</span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{grv.category}</td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-600">{grv.subject}</td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {grv.assignedTo || <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {grv.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedGrv(grv);
                          setStatus(grv.status);
                          setAssignedTo(grv.assignedTo || '');
                          setAdminNotes(grv.adminNotes || '');
                          setAdminResponse(grv.adminResponse || '');
                        }}
                        className="px-3 py-1.5 bg-navy-900 hover:bg-royal-900 text-white rounded-lg text-xs font-bold"
                      >
                        Action / Respond
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTION MODAL */}
      {selectedGrv && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setSelectedGrv(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pb-3 border-b border-slate-100">
              <span className="font-mono text-xs font-bold text-royal-700 block mb-1">
                Ticket: {selectedGrv.referenceNo}
              </span>
              <h3 className="text-xl font-black text-navy-900">{selectedGrv.subject}</h3>
              <p className="text-xs text-slate-500 mt-1">
                Submitted by {selectedGrv.company?.name} • Category: {selectedGrv.category}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed mb-6">
              {selectedGrv.description}
            </div>

            <form onSubmit={handleUpdateGrievance} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status *</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="ASSIGNED">Assigned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign Officer / Agency</label>
                  <input
                    type="text"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    placeholder="e.g. BESCOM Harohalli Substation Liaison"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Internal Secretarial Notes (Private)</label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Internal comments or phone calls logged with KIADB or BESCOM engineers..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                ></textarea>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Official Response to Member (Visible in Member Portal)
                </label>
                <textarea
                  rows={3}
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Inform the member of steps taken, inspection schedule, or resolution details..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedGrv(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50"
                >
                  {saving ? 'Updating...' : 'Save & Notify Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
