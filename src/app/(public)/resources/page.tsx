'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Download,
  Lock,
  Search,
  Calendar,
  Tag,
  CheckCircle,
  FileCheck,
  ShieldAlert,
} from 'lucide-react';

interface ResourceItem {
  id: string;
  title: string;
  description: string;
  category: string;
  fileType: string;
  fileUrl: string;
  fileSize: string | null;
  isMemberOnly: boolean;
  publishDate: string;
  downloadCount: number;
  canDownload: boolean;
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isMemberOrAdmin, setIsMemberOrAdmin] = useState(false);

  const categories = [
    'ALL',
    'Industrial Policies',
    'Government Guidelines',
    'HIA Circulars',
    'Notices and Announcements',
    'Membership Application Forms',
    'Other Forms and Downloads',
    'Reports and Publications',
  ];

  useEffect(() => {
    fetchResources();
  }, [selectedCategory, search]);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/resources?category=${selectedCategory}&search=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.resources) {
        setResources(data.resources);
        setIsMemberOrAdmin(data.isMemberOrAdmin);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (res: ResourceItem) => {
    if (res.isMemberOnly && !res.canDownload) {
      alert('This is a restricted member-only document. Please log in with an approved HIA member account to download.');
      return;
    }
    // Simulate download
    const element = document.createElement('a');
    const file = new Blob([`Harohalli Industrial Association (HIA) Document\nTitle: ${res.title}\nCategory: ${res.category}\nDate: ${res.publishDate}\n\n[Official HIA Document Repository - Sample Text]`], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${res.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${res.fileType.toLowerCase()}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Header */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Official Repository
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              Resources & Downloads
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Access statutory industrial policies, KIADB building regulations, KSPCB guidelines,
              HIA traffic circulars, membership enrollment forms, and infrastructure survey reports.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Search & Category Filter */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-8 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search circulars, bylaws, forms, or guidelines..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-navy-900 text-white shadow'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Resources Table / Cards */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
            <p className="text-xs font-semibold text-slate-600">Loading resources repository...</p>
          </div>
        ) : resources.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy-900 mb-1">No documents found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No circulars or guidelines matched your filter criteria.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resources.map((res) => (
              <div
                key={res.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200">
                      {res.category}
                    </span>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {res.fileType} • {res.fileSize || '1.2 MB'}
                    </span>
                  </div>

                  <h3 className="font-bold text-navy-900 text-base mb-2 leading-snug">
                    {res.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                    {res.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(res.publishDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {res.isMemberOnly ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        <Lock className="w-3 h-3 text-amber-600" /> Member Only
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        Public Document
                      </span>
                    )}
                  </div>

                  {res.isMemberOnly && !res.canDownload ? (
                    <Link
                      href="/auth"
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition-colors border border-slate-300"
                    >
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      Sign in to Access Document
                    </Link>
                  ) : (
                    <button
                      onClick={() => handleDownload(res)}
                      className="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow"
                    >
                      <Download className="w-3.5 h-3.5 text-lime" />
                      Download {res.fileType}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
