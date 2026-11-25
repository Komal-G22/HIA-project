import React from 'react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import Image from 'next/image';
import {
  Building2,
  Users,
  ShieldCheck,
  Calendar,
  Briefcase,
  ArrowRight,
  TrendingUp,
  MapPin,
  FileText,
  Clock,
  Sparkles,
  ChevronRight,
  Award,
  Zap,
} from 'lucide-react';
import prisma from '@/backend/db';

export default async function HomePage() {
  const t = await getTranslations('home');

  // Fetch live announcements from Neon PostgreSQL (active, not expired, most recent first)
  let announcements: any[] = [];
  try {
    announcements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } },
        ],
      },
      orderBy: [
        { priority: 'desc' }, // URGENT > HIGH > NORMAL
        { publishedAt: 'desc' },
      ],
      take: 10,
      select: { id: true, title: true, content: true, priority: true, publishedAt: true },
    });
  } catch (err) {
    // Graceful degradation — homepage still renders if DB is briefly unavailable
    console.warn('[HIA] Homepage: could not fetch announcements:', err);
  }

  const upcomingEvents: any[] = [];
  const featuredMembers: any[] = [];
  const recentOpportunities: any[] = [];

  const stats = {
    totalMemberIndustries: '—',
    industrialAcresDeveloped: '—',
    directEmploymentGenerated: '—',
    annualExportTurnover: '—',
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. HERO SECTION */}
      <section className="relative bg-navy-900 text-white overflow-hidden py-20 lg:py-28 border-b-4 border-lime">
        {/* Subtle geometric background overlay */}
        <div
          className="absolute inset-0 opacity-15 bg-cover bg-center mix-blend-luminosity"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1600&auto=format&fit=crop&q=80')",
          }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/95 to-royal-900/80"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            {/* Tagline Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-800/80 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider mb-6">
              <span className="w-2 h-2 rounded-full bg-lime animate-pulse"></span>
              {t('tagline')}
            </div>

            {/* Official Heading */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight mb-6">
              {t('heading')}{' '}<span className="text-lime">{t('headingHighlight')}</span>{' '}{t('headingEnd')}
            </h1>

            {/* Short Description */}
            <p className="text-lg sm:text-xl text-slate-300 leading-relaxed mb-8 font-normal">
              {t('description')}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/members"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-lime hover:bg-lime-light text-navy-900 font-bold text-base transition-all shadow-lg hover:shadow-lime/20"
              >
                <Users className="w-5 h-5" />
                {t('exploreMembers')}
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-navy-800/80 hover:bg-navy-700 text-white font-semibold text-base border border-slate-600 transition-colors"
              >
                {t('learnAbout')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/join"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-royal-700 hover:bg-royal-600 text-white font-semibold text-base transition-colors"
              >
                {t('applyMembership')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ANNOUNCEMENTS TICKER — Live from Neon PostgreSQL */}
      {announcements.length > 0 && (
        <section className={`border-b py-3 ${
          announcements.some((a) => a.priority === 'URGENT')
            ? 'bg-red-50 border-red-200'
            : announcements.some((a) => a.priority === 'HIGH')
            ? 'bg-amber-50 border-amber-200'
            : 'bg-blue-50 border-blue-200'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center gap-3">
            <div className={`flex items-center gap-2 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded shrink-0 ${
              announcements.some((a) => a.priority === 'URGENT')
                ? 'text-red-900 bg-red-100/80'
                : announcements.some((a) => a.priority === 'HIGH')
                ? 'text-amber-900 bg-amber-100/80'
                : 'text-royal-900 bg-royal-100/80'
            }`}>
              <Zap className="w-3.5 h-3.5 fill-current" />
              {announcements.some((a) => a.priority === 'URGENT')
                ? 'Urgent Notice'
                : 'Latest Announcements'}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                {announcements.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      item.priority === 'URGENT'
                        ? 'bg-red-600 animate-pulse'
                        : item.priority === 'HIGH'
                        ? 'bg-amber-500'
                        : 'bg-royal-700'
                    }`} />
                    {item.priority === 'URGENT' && (
                      <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-red-600 text-white tracking-wide">
                        Urgent
                      </span>
                    )}
                    {item.priority === 'HIGH' && (
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 tracking-wide">
                        Priority
                      </span>
                    )}
                    <span className="font-semibold text-navy-900">{item.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. ASSOCIATION HIGHLIGHTS & STATISTICS (Editable Sample Data) */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-royal-800 mb-2">
              Industrial Scale & Impact
            </h2>
            <p className="text-3xl font-black text-navy-900 tracking-tight">
              Harohalli at a Glance
            </p>
            <p className="text-xs text-slate-500 mt-2 italic">
              * Demonstration sample figures — easily updated via the HIA Administrator Dashboard.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-navy-900 text-lime flex items-center justify-center mx-auto mb-4 shadow">
                <Building2 className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {stats.totalMemberIndustries || '450+'}
              </p>
              <p className="text-sm font-semibold text-slate-700">Member Industries</p>
              <p className="text-xs text-slate-500 mt-1">Across Phases 1, 2 & 3</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-royal-700 text-white flex items-center justify-center mx-auto mb-4 shadow">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {stats.industrialAcresDeveloped || '3,200+'}
              </p>
              <p className="text-sm font-semibold text-slate-700">Acres Developed</p>
              <p className="text-xs text-slate-500 mt-1">KIADB Industrial Hub</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-lime-dark text-white flex items-center justify-center mx-auto mb-4 shadow">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {stats.directEmploymentGenerated || '65,000+'}
              </p>
              <p className="text-sm font-semibold text-slate-700">Workforce Employed</p>
              <p className="text-xs text-slate-500 mt-1">Direct & Indirect Jobs</p>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-xl p-6 text-center card-hover-effect">
              <div className="w-12 h-12 rounded-lg bg-navy-800 text-lime flex items-center justify-center mx-auto mb-4 shadow">
                <TrendingUp className="w-6 h-6" />
              </div>
              <p className="text-3xl lg:text-4xl font-black text-navy-900 mb-1">
                {stats.annualExportTurnover || '₹4,800 Cr+'}
              </p>
              <p className="text-sm font-semibold text-slate-700">Annual Economic Output</p>
              <p className="text-xs text-slate-500 mt-1">Global & Domestic Supply</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. UPCOMING EVENTS PREVIEW (Featuring Safety Workshop) */}
      <section className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                Association Calendar
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                Upcoming Events & Workshops
              </h2>
            </div>
            <Link
              href="/events"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              View Full Events Calendar <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((evt) => {
              const totalRegistrants = evt.registrations.reduce(
                (sum, r) => sum + r.participants.length,
                0
              );
              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col card-hover-effect"
                >
                  <div className="relative h-48 bg-slate-200">
                    <img
                      src={evt.bannerImage}
                      alt={evt.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 bg-navy-900/90 text-lime font-bold text-xs px-2.5 py-1 rounded shadow">
                      {evt.registrationFee === 0 ? 'Free for Members' : `₹${evt.registrationFee} / person`}
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-2">
                        <Calendar className="w-3.5 h-3.5 text-royal-700" />
                        <span>
                          {new Date(evt.date).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                        <span>•</span>
                        <Clock className="w-3.5 h-3.5 text-royal-700" />
                        <span>{evt.startTime}</span>
                      </div>

                      <h3 className="text-lg font-bold text-navy-900 mb-2 leading-snug line-clamp-2">
                        {evt.title}
                      </h3>

                      <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                        {evt.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 py-3 border-t border-slate-100">
                        <span>Max {evt.maxParticipantsPerCompany} participants / company</span>
                        <span className="font-semibold text-navy-900">{totalRegistrants} registered</span>
                      </div>

                      <Link
                        href={`/events/${evt.slug}`}
                        className="mt-2 block w-full py-2.5 text-center text-sm font-bold rounded-lg bg-navy-900 hover:bg-royal-900 text-white transition-colors"
                      >
                        View Details & Register
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. MEMBER INDUSTRY HIGHLIGHTS */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                Industry Excellence
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                Featured Member Industries
              </h2>
            </div>
            <Link
              href="/members"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              Browse Complete Directory <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredMembers.map((company) => (
              <div
                key={company.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-royal-800 bg-royal-50 px-2 py-0.5 rounded border border-royal-100">
                      {company.membershipNo || 'HIA Member'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {company.sector}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                      <img
                        src={company.logo || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=100&auto=format&fit=crop&q=80'}
                        alt={company.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <h3 className="font-bold text-navy-900 leading-tight">
                      {company.name}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mb-4">
                    {company.productsServices}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 truncate max-w-[180px]">
                    {company.address}
                  </span>
                  <Link
                    href={`/members/${company.id}`}
                    className="text-xs font-bold text-royal-700 hover:text-navy-900 flex items-center gap-1"
                  >
                    Profile <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LATEST INDUSTRIAL OPPORTUNITIES (Jobs & Training) */}
      <section className="py-16 bg-lightBlue-50 border-b border-lightBlue-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
                Careers & Talent Hub
              </span>
              <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
                Latest Industrial Opportunities
              </h2>
            </div>
            <Link
              href="/opportunities"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              View All Openings <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between card-hover-effect"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-lime/20 text-lime-dark text-xs font-bold px-2 py-0.5 rounded border border-lime/30">
                      {opp.opportunityType}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      Deadline: {new Date(opp.applicationDeadline).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-navy-900 mb-1">
                    {opp.title}
                  </h3>
                  <p className="text-xs font-semibold text-royal-700 mb-3">
                    {opp.company.name}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-3 mb-4">
                    {opp.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {opp.location}
                  </span>
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:text-royal-700"
                  >
                    Apply Now <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INDUSTRIAL AREA GALLERY & INFRASTRUCTURE PREVIEW */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
              Photographic Tour
            </span>
            <h2 className="text-3xl font-black text-navy-900 tracking-tight mt-1">
              Harohalli Industrial Landscape
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Advanced manufacturing lines, multi-axle freight roads, 66/11kV substations, and modern logistics yards.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="group relative rounded-xl overflow-hidden h-52 bg-slate-100">
              <img
                src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=500&auto=format&fit=crop&q=80"
                alt="Precision CNC Manufacturing"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-transparent to-transparent flex items-end p-4">
                <p className="text-white font-semibold text-xs">Precision CNC Machinery</p>
              </div>
            </div>

            <div className="group relative rounded-xl overflow-hidden h-52 bg-slate-100">
              <img
                src="https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=500&auto=format&fit=crop&q=80"
                alt="Structural Engineering Fabrication"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-transparent to-transparent flex items-end p-4">
                <p className="text-white font-semibold text-xs">Heavy Steel Fabrication</p>
              </div>
            </div>

            <div className="group relative rounded-xl overflow-hidden h-52 bg-slate-100">
              <img
                src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=500&auto=format&fit=crop&q=80"
                alt="Logistics & Warehousing Hub"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-transparent to-transparent flex items-end p-4">
                <p className="text-white font-semibold text-xs">Grade-A Warehousing</p>
              </div>
            </div>

            <div className="group relative rounded-xl overflow-hidden h-52 bg-slate-100">
              <img
                src="https://images.unsplash.com/photo-1563986768609-322da13575f3?w=500&auto=format&fit=crop&q=80"
                alt="Automotive Components Stamping"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-transparent to-transparent flex items-end p-4">
                <p className="text-white font-semibold text-xs">Automotive Robotics Line</p>
              </div>
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/industries"
              className="inline-flex items-center gap-2 text-sm font-bold text-royal-700 hover:text-royal-900"
            >
              Explore Industrial Infrastructure & Interactive Map <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. CALL TO ACTION / JOIN HIA */}
      <section className="bg-navy-900 text-white py-16 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Is Your Industry Operating in KIADB Harohalli?
          </h2>
          <p className="text-slate-300 text-base max-w-2xl mx-auto mb-8">
            Join 450+ leading enterprises to access unified government liaison, emergency industrial support,
            BESCOM & KIADB grievance escalation, B2B member networking, and subsidized technical skilling.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/join"
              className="px-8 py-3.5 rounded-lg bg-lime hover:bg-lime-light text-navy-900 font-bold text-base transition-colors shadow-lg"
            >
              Apply for HIA Membership
            </Link>
            <Link
              href="/contact"
              className="px-8 py-3.5 rounded-lg bg-royal-800 hover:bg-royal-700 text-white font-bold text-base transition-colors"
            >
              Contact the Secretariat
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}