'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CompanyLogo } from '@/frontend/components/company/CompanyProfileHeader';
import {
  Briefcase,
  Search,
  Filter,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  GraduationCap,
  Sparkles,
  Users,
} from 'lucide-react';

interface OpportunityItem {
  id: string;
  title: string;
  opportunityType: string;
  industrySector: string;
  location: string;
  employmentType: string;
  description: string;
  salaryRange: string | null;
  vacancies: number;
  applicationDeadline: string;
  createdAt: string;
  company: {
    id: string;
    name: string;
    logo: string | null;
    sector: string;
  };
}

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const types = ['ALL', 'JOB', 'INTERNSHIP', 'APPRENTICESHIP', 'TRAINING'];
  const sectors = [
    'ALL',
    'Manufacturing & Heavy Machinery',
    'Engineering & Fabrication',
    'Automotive & Auto Components',
    'Chemicals & Packaging',
    'Food & Beverage',
    'Logistics & Supply Chain',
  ];

  useEffect(() => {
    const fetchOpportunities = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const params = new URLSearchParams({ search, type: selectedType, sector: selectedSector });
        const res = await fetch(`/api/opportunities?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load opportunities.');
        setOpportunities(data.opportunities || []);
      } catch (err) {
        console.error(err);
        setOpportunities([]);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchOpportunities();
  }, [search, selectedType, selectedSector]);
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Header */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Talent & Careers Portal
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              Industrial Opportunities
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Explore job openings, apprenticeships, NATS graduate training, and technical engineering
              positions published directly by verified HIA member factories in Harohalli.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search job title, skills, or company name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
              >
                <option value="ALL">All Opportunity Types</option>
                {types.filter((t) => t !== 'ALL').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
              >
                <option value="ALL">All Sectors</option>
                {sectors.filter((s) => s !== 'ALL').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Opportunity Cards Listing */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
            <p className="text-xs font-semibold text-slate-600">Loading industrial vacancies...</p>
          </div>
        ) : loadError ? (
          <div role="alert" className="text-center py-16 bg-white rounded-2xl border border-amber-200 p-8">
            <Briefcase className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy-900 mb-1">Opportunities are temporarily unavailable</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              We could not load opportunities right now. Please try again later.
            </p>
          </div>
        ) : opportunities.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy-900 mb-1">Opportunities Coming Soon</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              New job openings, internships, and training opportunities will be announced here. Please check back soon.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-lime-dark bg-lime/20 px-2.5 py-0.5 rounded border border-lime/30">
                      {opp.opportunityType}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {opp.employmentType}
                    </span>
                  </div>

                  <h3 className="font-bold text-navy-900 text-base mb-1 leading-snug">
                    {opp.title}
                  </h3>

                  <div className="flex items-center gap-2 mb-3">
                    <CompanyLogo company={opp.company} size="xs" />
                    <span className="text-xs font-bold text-royal-700" data-no-translate="true">{opp.company.name}</span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                    {opp.description}
                  </p>

                  <div className="space-y-1.5 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{opp.location}</span>
                    </div>
                    {opp.salaryRange && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{opp.salaryRange}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-[11px] text-slate-400">
                    Closes: {new Date(opp.applicationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>

                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs transition-colors shadow"
                  >
                    View Details & Apply <ArrowRight className="w-3.5 h-3.5 text-lime" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
