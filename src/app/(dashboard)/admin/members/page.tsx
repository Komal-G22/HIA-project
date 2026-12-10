'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';

export default function AdminMembersPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'LISTED' | 'HIDDEN'>('ALL');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetchCompanies();
  }, [search]);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/members?all=true&sort=membership_asc&search=${encodeURIComponent(search)}&limit=100`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (data.companies) {
        setCompanies(data.companies);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const togglePublic = async (companyId: string, currentVal: boolean) => {
    setTogglingId(companyId);
    try {
      const res = await fetch(`/api/members/${companyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentVal }),
      });
      if (res.ok) {
        setCompanies((prev) =>
          prev.map((c) => (c.id === companyId ? { ...c, isPublic: !currentVal } : c))
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredCompanies = companies.filter((c) => {
    const listed = Boolean(c.isPublic && c.status === 'ACTIVE');
    if (visibilityFilter === 'LISTED') return listed;
    if (visibilityFilter === 'HIDDEN') return !listed;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Registered Member Industries
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Directory of active manufacturing, engineering, and logistics member enterprises in KIADB Harohalli.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as 'ALL' | 'LISTED' | 'HIDDEN')}
            aria-label="Filter by directory visibility"
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-semibold text-slate-700"
          >
            <option value="ALL">All Companies ({companies.length})</option>
            <option value="LISTED">
              Publicly Listed ({companies.filter((c) => c.isPublic && c.status === 'ACTIVE').length})
            </option>
            <option value="HIDDEN">
              Hidden ({companies.filter((c) => !(c.isPublic && c.status === 'ACTIVE')).length})
            </option>
          </select>

          <div className="w-full sm:w-72 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by company or membership no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-xs bg-white"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading member records...</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Membership No.</th>
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Sector</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Directory Visibility</th>
                  <th className="py-3 px-4 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompanies.map((c) => {
                  const listed = Boolean(c.isPublic && c.status === 'ACTIVE');
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-royal-800 whitespace-nowrap">
                        {c.membershipNo}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-navy-900">{c.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{c.sector}</td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">{c.address}</td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div>{c.contactEmail || <span className="text-slate-400">—</span>}</div>
                        <span className="text-[10px] text-slate-400">{c.contactPhone}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {listed ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Publicly Listed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[10px] border border-slate-200">
                              <EyeOff className="w-3 h-3 text-slate-500" /> Hidden ({c.status})
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={togglingId === c.id}
                            onClick={() => togglePublic(c.id, Boolean(c.isPublic))}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[10px] font-bold text-royal-700 hover:bg-royal-50 disabled:opacity-50"
                          >
                            {c.isPublic ? (
                              <>
                                <EyeOff className="w-3 h-3" /> Unlist
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3" /> Publish
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/members/${encodeURIComponent(c.profileSlug || c.id)}`}
                          target="_blank"
                          className="text-royal-700 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
