'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Building2,
  Search,
  LayoutGrid,
  List,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Globe,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { CompanyLogo, shortLocation } from '@/frontend/components/company/CompanyProfileHeader';

export interface DirectoryCompany {
  profileSlug: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  address: string;
  website: string | null;
  overview: string | null;
  description: string;
  productsServices: string;
  status?: string;
  establishedYear: string | null;
  employeeCount: string | null;
}

export interface InitialDirectoryData {
  companies: DirectoryCompany[];
  sectors: string[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

function getBusinessDescription(company: DirectoryCompany): string {
  const candidates = [
    company.overview?.trim(),
    company.description?.trim(),
    company.productsServices?.trim(),
  ].filter(Boolean) as string[];
  if (candidates.length > 0) return candidates[0];
  if (company.sector && company.sector !== 'Not specified') {
    return `${company.sector} enterprise`;
  }
  return 'Registered HIA Member Enterprise';
}

function safeWebsiteHref(website: string | null | undefined): string | null {
  if (!website) return null;
  const trimmed = website.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export default function MembersDirectoryClient({
  initialData,
}: {
  initialData: InitialDirectoryData;
}) {
  const [companies, setCompanies] = useState<DirectoryCompany[]>(initialData.companies);
  const [sectors, setSectors] = useState<string[]>(initialData.sectors);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [sort, setSort] = useState('membership_asc');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [page, setPage] = useState(initialData.currentPage || 1);
  const [pageSize] = useState(initialData.pageSize || 15);
  const [totalPages, setTotalPages] = useState(initialData.totalPages || 1);
  const [totalCount, setTotalCount] = useState(initialData.totalCount || 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isInitialMount = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      setSearch((prev) => {
        if (prev === normalized) return prev;
        setPage(1);
        return normalized;
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (
      isInitialMount.current &&
      search === '' &&
      selectedSector === 'ALL' &&
      sort === 'membership_asc' &&
      page === (initialData.currentPage || 1)
    ) {
      isInitialMount.current = false;
      return;
    }
    isInitialMount.current = false;

    const controller = new AbortController();
    const fetchMembers = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          search,
          sector: selectedSector,
          sort,
          page: String(page),
          limit: String(pageSize),
        });
        const res = await fetch(`/api/members?${params}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load members.');
        setCompanies(data.companies || []);
        setSectors(data.sectors || []);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load member directory right now.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    fetchMembers();
    return () => controller.abort();
  }, [search, selectedSector, sort, page, pageSize, initialData.currentPage]);

  const startIndex = (page - 1) * pageSize;
  const showingFrom = totalCount === 0 ? 0 : startIndex + 1;
  const showingTo = startIndex + companies.length;

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setSelectedSector('ALL');
    setSort('membership_asc');
    setPage(1);
  };

  const pageNumbers = (() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    for (let i = adjustedStart; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  })();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Header */}
      <section className="bg-navy-900 text-white py-12 sm:py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Verified Enterprise Directory
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight mb-3">
              HIA Members Directory
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Explore officially registered and publicly listed manufacturing, engineering, automotive, and service
              member enterprises of the Harohalli Industrial Association.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 mb-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search member companies by name, membership code, or description"
                placeholder="Search by company name or membership code (e.g. HIA01)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 focus:border-royal-700"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sector Dropdown */}
            <div className="md:col-span-3">
              <select
                aria-label="Filter by industry sector"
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
                aria-label="Sort member companies"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 bg-white"
              >
                <option value="membership_asc">Membership Code</option>
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
                <option value="newest">Recently Listed</option>
              </select>
            </div>

            {/* Table vs Card View Toggle */}
            <div className="md:col-span-2 flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table View"
                aria-pressed={viewMode === 'table'}
                className={`p-2.5 rounded-lg border transition-colors ${
                  viewMode === 'table'
                    ? 'bg-royal-50 border-royal-700 text-royal-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                title="List / Table View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('card')}
                aria-label="Card View"
                aria-pressed={viewMode === 'card'}
                className={`p-2.5 rounded-lg border transition-colors ${
                  viewMode === 'card'
                    ? 'bg-royal-50 border-royal-700 text-royal-800'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                title="Grid / Card View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500 font-medium">
            <span>
              {totalCount === 0
                ? '0 listed member companies'
                : `Showing ${showingFrom}–${showingTo} of ${totalCount} publicly listed member companies`}
            </span>
            {search || selectedSector !== 'ALL' ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-royal-700 hover:underline font-semibold"
              >
                Clear all filters
              </button>
            ) : null}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mb-3"></div>
            <p className="text-sm font-semibold text-slate-600">Loading verified HIA member records...</p>
          </div>
        ) : companies.length === 0 ? (
          /* Empty State */
          <div className="text-center py-16 sm:py-20 bg-white rounded-xl border border-slate-200 p-8">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              {search || selectedSector !== 'ALL'
                ? 'No matching member companies found'
                : 'No member companies publicly listed yet'}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              {search || selectedSector !== 'ALL'
                ? 'Try searching with a different company name, membership code (e.g. HIA01), or clear your filters.'
                : 'Approved and publicly listed HIA member companies appear here automatically.'}
            </p>
            {(search || selectedSector !== 'ALL') && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-semibold hover:bg-royal-900"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : viewMode === 'table' ? (
          /* PRIMARY DIRECTORY TABLE VIEW (Horizontally scrollable on smaller screens) */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm text-slate-700">
                <thead className="bg-navy-900 text-xs font-bold text-white uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 w-16 text-center">Sl. No.</th>
                    <th className="py-3.5 px-4 w-36">Membership Code</th>
                    <th className="py-3.5 px-4 min-w-[230px]">Company Name</th>
                    <th className="py-3.5 px-4 min-w-[280px]">Business Description &amp; Products</th>
                    <th className="py-3.5 px-4 min-w-[180px]">Location &amp; Website</th>
                    <th className="py-3.5 px-4 w-28 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {companies.map((company, index) => {
                    const serialNumber = startIndex + index + 1;
                    const description = getBusinessDescription(company);
                    const profileHref = `/members/${encodeURIComponent(company.profileSlug)}`;
                    const websiteHref = safeWebsiteHref(company.website);
                    const locationText = company.address ? shortLocation(company.address) : 'Harohalli Industrial Area';
                    return (
                      <tr
                        key={company.profileSlug}
                        className="hover:bg-royal-50/40 transition-colors group"
                      >
                        <td className="py-4 px-4 text-center font-semibold text-xs text-slate-500 tabular-nums align-top">
                          {serialNumber}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap align-top">
                          <Link
                            href={profileHref}
                            className="inline-block font-mono font-bold text-xs text-royal-800 bg-royal-50 px-2.5 py-1 rounded border border-royal-200 hover:bg-royal-100 transition-colors"
                            data-no-translate="true"
                          >
                            {company.membershipNo || 'HIA'}
                          </Link>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <Link href={profileHref} className="flex items-start gap-3 group/link">
                            <CompanyLogo company={company} size="sm" />
                            <div className="min-w-0">
                              <span
                                className="font-bold text-navy-900 group-hover/link:text-royal-700 group-hover/link:underline block leading-snug"
                                data-no-translate="true"
                              >
                                {company.name}
                              </span>
                              <span className="inline-block mt-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                {company.sector && company.sector !== 'Not specified'
                                  ? company.sector
                                  : 'HIA Industry'}
                              </span>
                            </div>
                          </Link>
                        </td>
                        <td className="py-4 px-4 text-xs sm:text-sm text-slate-600 align-top">
                          <Link href={profileHref} className="block space-y-1.5">
                            <p className="line-clamp-2 leading-relaxed text-slate-700">{description}</p>
                            {company.productsServices &&
                              company.productsServices.trim() !== description && (
                                <p className="text-xs text-slate-500 line-clamp-1">
                                  <span className="font-semibold text-slate-600">Products &amp; Services:</span>{' '}
                                  {company.productsServices}
                                </p>
                              )}
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-royal-700 group-hover:translate-x-0.5 transition-transform">
                              View Company Profile <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </Link>
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-600 align-top space-y-1.5">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-royal-700 shrink-0 mt-0.5" />
                            <span className="line-clamp-2" data-no-translate="true">
                              {locationText}
                            </span>
                          </div>
                          {websiteHref && (
                            <a
                              href={websiteHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-royal-700 hover:underline font-medium"
                              data-no-translate="true"
                            >
                              <Globe className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[160px]">
                                {websiteHref.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                              </span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center whitespace-nowrap align-top">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full text-[11px] border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* GRID / CARD VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companies.map((company, index) => {
              const serialNumber = startIndex + index + 1;
              const description = getBusinessDescription(company);
              const profileHref = `/members/${encodeURIComponent(company.profileSlug)}`;
              const websiteHref = safeWebsiteHref(company.website);
              const locationText = company.address ? shortLocation(company.address) : 'Harohalli Industrial Area';
              return (
                <div
                  key={company.profileSlug}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm hover:shadow-md hover:border-royal-300 transition-all group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-500">#{serialNumber}</span>
                        <span
                          className="text-xs font-bold text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200 font-mono"
                          data-no-translate="true"
                        >
                          {company.membershipNo || 'HIA Member'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active
                      </span>
                    </div>

                    <Link href={profileHref} className="flex items-start gap-3.5 mb-3">
                      <CompanyLogo company={company} size="sm" />
                      <div className="min-w-0">
                        <h3
                          className="font-bold text-navy-900 group-hover:text-royal-700 text-base leading-snug"
                          data-no-translate="true"
                        >
                          {company.name}
                        </h3>
                        <span className="inline-block mt-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {company.sector && company.sector !== 'Not specified'
                            ? company.sector
                            : 'HIA Industry'}
                        </span>
                      </div>
                    </Link>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-3">
                      <MapPin className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                      <span className="truncate" data-no-translate="true">
                        {locationText}
                      </span>
                    </p>

                    <div className="text-xs text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1.5">
                      <div>
                        <strong className="text-navy-900 block mb-0.5">Business Description:</strong>
                        <p className="line-clamp-2 leading-relaxed">{description}</p>
                      </div>
                      {company.productsServices &&
                        company.productsServices.trim() !== description && (
                          <p className="text-[11px] text-slate-500 line-clamp-1">
                            <span className="font-semibold text-slate-600">Products:</span>{' '}
                            {company.productsServices}
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {websiteHref ? (
                      <a
                        href={websiteHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-royal-700 hover:underline truncate max-w-[150px]"
                        data-no-translate="true"
                      >
                        <Globe className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {websiteHref.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                        </span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {company.employeeCount ? `${company.employeeCount} Workforce` : 'Verified Member'}
                      </span>
                    )}
                    <Link
                      href={profileHref}
                      className="inline-flex items-center gap-1 text-xs font-bold text-royal-700 hover:text-navy-900 shrink-0"
                    >
                      View Profile <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav aria-label="Directory pagination" className="mt-8 flex flex-wrap justify-center items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              aria-label="Previous page"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                aria-current={num === page ? 'page' : undefined}
                className={`px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
                  num === page
                    ? 'bg-navy-900 border-navy-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              aria-label="Next page"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:opacity-40 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
