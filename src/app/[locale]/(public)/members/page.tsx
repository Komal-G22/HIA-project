'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Search,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface Company {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  address: string;
  website: string | null;
  contactEmail: string;
  contactPhone: string;
  productsServices: string;
  establishedYear: string | null;
  employeeCount: string | null;
}

export default function MembersDirectoryPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [sort, setSort] = useState('name_asc');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMembers = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ search, sector: selectedSector, sort, page: String(page), limit: '12' });
        const res = await fetch(`/api/members?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load members.');
        setCompanies(data.companies || []);
        setSectors(data.sectors || []);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error(err);
        setCompanies([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, [search, selectedSector, sort, page]);
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Header */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Verified Enterprise Directory
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              HIA Members Directory
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Explore officially approved manufacturing, engineering, automotive, and logistics member companies
              registered with the Harohalli Industrial Association.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search by company name, products, or membership no..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 focus:border-royal-700"
              />
            </div>

            {/* Sector Dropdown */}
            <div className="md:col-span-3">
              <select
                value={selectedSector}
                onChange={(e) => {
                  setSelectedSector(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 bg-white"
              >
                <option value="ALL">All Industry Sectors</option>
                {sectors.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 bg-white"
              >
                <option value="name_asc">Name (A-Z)</option>
                <option value="name_desc">Name (Z-A)</option>
                <option value="membership_asc">Membership No.</option>
                <option value="newest">Recently Registered</option>
              </select>
            </div>

            {/* Card vs Table View Toggle */}
            <div className="md:col-span-2 flex justify-end gap-1">
              <button
                onClick={() => setViewMode('card')}
                className={`p-2.5 rounded-lg border transition-colors ${
                  viewMode === 'card'
                    ? 'bg-royal-50 border-royal-700 text-royal-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                title="Card View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2.5 rounded-lg border transition-colors ${
                  viewMode === 'table'
                    ? 'bg-royal-50 border-royal-700 text-royal-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 font-medium">
            <span>
              Showing {companies.length} of {totalCount} member industries
            </span>
            {search || selectedSector !== 'ALL' ? (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedSector('ALL');
                }}
                className="text-royal-700 hover:underline font-semibold"
              >
                Clear all filters
              </button>
            ) : null}
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mb-3"></div>
            <p className="text-sm font-semibold text-slate-600">Loading verified HIA member records...</p>
          </div>
        ) : companies.length === 0 ? (
          /* Empty State */
          <div className="text-center py-20 bg-white rounded-xl border border-slate-200 p-8">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-navy-900 mb-1">HIA Member Directory Coming Soon</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
              We couldn’t find any registered member industries matching your criteria. Try adjusting your search keywords or sector filter.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedSector('ALL');
              }}
              className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'card' ? (
          /* CARD VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companies.map((company) => (
              <div
                key={company.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-bold text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200 font-mono" data-no-translate="true">
                      {company.membershipNo || 'HIA Member'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded truncate max-w-[140px]">
                      {company.sector}
                    </span>
                  </div>

                  <div className="flex items-start gap-3.5 mb-4">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={
                          company.logo ||
                          'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=100&auto=format&fit=crop&q=80'
                        }
                        alt={company.name}
                        data-no-translate="true"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-bold text-navy-900 text-base leading-snug" data-no-translate="true">
                        {company.name}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                        <span className="truncate max-w-[200px]" data-no-translate="true">{company.address}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <strong className="text-navy-900 block mb-1">Products & Capabilities:</strong>
                    <p className="line-clamp-2">{company.productsServices}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {company.employeeCount ? `${company.employeeCount} Workforce` : 'Verified Member'}
                  </span>
                  <Link
                    href={`/members/${company.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-royal-700 hover:text-navy-900"
                  >
                    View Full Profile <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* TABLE VIEW */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-xs font-bold text-navy-900 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Membership No.</th>
                    <th className="py-3 px-4">Company Name</th>
                    <th className="py-3 px-4">Sector</th>
                    <th className="py-3 px-4">Products & Services</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companies.map((company) => (
                    <tr key={company.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-xs text-royal-800 whitespace-nowrap">
                        <span data-no-translate="true">{company.membershipNo}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-navy-900">
                        <span data-no-translate="true">{company.name}</span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                          {company.sector}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {company.productsServices}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                        <span data-no-translate="true">{company.address}</span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/members/${company.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-royal-700 hover:underline"
                        >
                          View Profile <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex justify-center items-center gap-3">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-slate-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-slate-700 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
