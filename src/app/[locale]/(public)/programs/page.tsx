'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import {
  ShieldAlert,
  GraduationCap,
  Wrench,
  BookOpen,
  Award,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  ArrowRight,
  Filter,
} from 'lucide-react';

interface ProgramItem {
  id: string;
  title: string;
  category: string;
  description: string;
  schedule: string;
  location: string;
  fee: string;
  targetAudience: string;
  status: string;
  pastRecords: string | null;
  image: string | null;
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const categories = [
    'ALL',
    'Industrial Safety',
    'Skill Development',
    'Technical Training',
    'Workshops & Seminars',
    'Certification',
  ];

  useEffect(() => {
    const fetchPrograms = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const res = await fetch('/api/programs');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load programs.');
        setPrograms(data.programs || []);
      } catch (err) {
        console.error(err);
        setPrograms([]);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchPrograms();
  }, []);
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Banner */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Workforce Skilling & Technical Excellence
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              HIA Skilling & Training Programs
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Continuous vocational upskilling, industrial safety certification, CNC toolroom training,
              and compliance workshops tailored for the Harohalli industrial workforce.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? 'bg-navy-900 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
              }`}
            >
              {cat === 'ALL' ? 'All Programs' : cat}
            </button>
          ))}
        </div>

        {/* Programs Listing */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
            <p className="text-xs font-semibold text-slate-600">Loading programs...</p>
          </div>
        ) : loadError ? (
          <div role="alert" className="text-center py-16 bg-white rounded-2xl border border-amber-200 p-8">
            <BookOpen className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy-900 mb-1">Programs are temporarily unavailable</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              We could not load programs right now. Please try again later.
            </p>
          </div>
        ) : programs.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy-900 mb-1">Programs Coming Soon</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Our training programs and workshops will be announced here soon. Please check back later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {programs.map((prog) => (
              <div
                key={prog.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between card-hover-effect"
              >
                <div>
                  <div className="relative h-48 bg-slate-200">
                    <SafeImage src={prog.image || 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600&auto=format&fit=crop&q=80'} alt={prog.title} className="w-full h-full object-cover" />
                    <div className="absolute top-3 left-3 bg-navy-900/90 text-lime font-bold text-xs px-2.5 py-1 rounded shadow">
                      {prog.category}
                    </div>
                    <div className="absolute top-3 right-3 bg-white/90 text-navy-900 font-bold text-xs px-2.5 py-1 rounded shadow">
                      {prog.status}
                    </div>
                  </div>

                  <div className="p-6">
                    <h3 className="text-xl font-bold text-navy-900 mb-2 leading-snug">
                      {prog.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {prog.description}
                    </p>

                    <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                        <span><strong>Schedule:</strong> {prog.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                        <span><strong>Venue:</strong> {prog.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                        <span><strong>Fee:</strong> {prog.fee}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                        <span><strong>Target:</strong> {prog.targetAudience}</span>
                      </div>
                    </div>

                    {prog.pastRecords && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                        <strong className="block mb-0.5">Past Cohort Track Record:</strong>
                        <span>{prog.pastRecords}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2">
                  <Link
                    href={`/contact?category=Events+%26+Programs&subject=Nomination+for+${encodeURIComponent(prog.title)}`}
                    className="w-full py-2.5 text-center rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs block transition-colors"
                  >
                    Nominate Employees / Register Interest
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
