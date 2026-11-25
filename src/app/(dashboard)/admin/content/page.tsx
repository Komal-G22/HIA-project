'use client';

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Save,
  CheckCircle2,
  Users,
  Award,
  TrendingUp,
  Megaphone,
} from 'lucide-react';

export default function AdminContentPage() {
  const [stats, setStats] = useState<any>({
    totalMemberIndustries: '450+',
    industrialAcresDeveloped: '3,200+',
    directEmploymentGenerated: '65,000+',
    annualExportTurnover: '₹4,800 Cr+',
  });

  const [officeBearers, setOfficeBearers] = useState<any[]>([]);
  const [officeBearerTeamName, setOfficeBearerTeamName] = useState('Team Sankalana');
  const [officeBearerTenure, setOfficeBearerTenure] = useState('2026–2028');
  const [managementCommittee, setManagementCommittee] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/content');
      const data = await res.json();
      if (data.contents) {
        if (data.contents.home_statistics) setStats(data.contents.home_statistics);
        if (data.contents.office_bearers_2026_2028) {
          const bearerContent = data.contents.office_bearers_2026_2028;
          if (Array.isArray(bearerContent)) {
            setOfficeBearers(bearerContent);
          } else if (bearerContent && Array.isArray(bearerContent.officeBearers)) {
            setOfficeBearerTeamName(bearerContent.teamName || 'Team Sankalana');
            setOfficeBearerTenure(bearerContent.tenure || '2026–2028');
            setOfficeBearers(bearerContent.officeBearers);
          }
        }
        if (data.contents.management_committee_2026_2028) setManagementCommittee(data.contents.management_committee_2026_2028);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'home_statistics',
          value: stats,
        }),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Error updating content');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOfficeBearers = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'office_bearers_2026_2028',
          value: {
            teamName: officeBearerTeamName,
            tenure: officeBearerTenure,
            officeBearers,
          },
        }),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Error updating content');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs font-semibold text-slate-600">Loading website configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 leading-tight">
          Website Content Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Edit homepage statistics, Office Bearers (2026–2028), and executive committee information.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Website content updated successfully! Public pages reflect the new information immediately.</span>
        </div>
      )}

      {/* 1. HOMEPAGE STATISTICS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-royal-700" />
          Homepage Statistics & Impact Counters (Editable)
        </h3>

        <form onSubmit={handleSaveStats} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Total Member Industries</label>
              <input
                type="text"
                value={stats.totalMemberIndustries || ''}
                onChange={(e) => setStats({ ...stats, totalMemberIndustries: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Acres Developed</label>
              <input
                type="text"
                value={stats.industrialAcresDeveloped || ''}
                onChange={(e) => setStats({ ...stats, industrialAcresDeveloped: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Workforce Employed</label>
              <input
                type="text"
                value={stats.directEmploymentGenerated || ''}
                onChange={(e) => setStats({ ...stats, directEmploymentGenerated: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Annual Economic Output</label>
              <input
                type="text"
                value={stats.annualExportTurnover || ''}
                onChange={(e) => setStats({ ...stats, annualExportTurnover: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 text-lime" /> Save Statistics
            </button>
          </div>
        </form>
      </div>

      {/* 2. OFFICE BEARERS 2026-2028 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <Award className="w-5 h-5 text-royal-700" />
          Office Bearers 2026–2028 (About Us Page)
        </h3>

        <form onSubmit={handleSaveOfficeBearers} className="space-y-6 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Team Name</label>
              <input
                type="text"
                value={officeBearerTeamName}
                onChange={(e) => setOfficeBearerTeamName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tenure</label>
              <input
                type="text"
                value={officeBearerTenure}
                onChange={(e) => setOfficeBearerTenure(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="space-y-4">
            {officeBearers.map((ob, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={ob.name}
                    onChange={(e) => {
                      const updated = [...officeBearers];
                      updated[idx].name = e.target.value;
                      setOfficeBearers(updated);
                    }}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={ob.designation}
                    onChange={(e) => {
                      const updated = [...officeBearers];
                      updated[idx].designation = e.target.value;
                      setOfficeBearers(updated);
                    }}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Photograph URL</label>
                  <input
                    type="text"
                    value={ob.image || ''}
                    onChange={(e) => {
                      const updated = [...officeBearers];
                      updated[idx].image = e.target.value;
                      setOfficeBearers(updated);
                    }}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                    placeholder="/images/office-bearer.jpg"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 text-lime" /> Update Office Bearers
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
