'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Target,
  Eye,
  Award,
  Users,
  ShieldCheck,
  CheckCircle2,
  Mail,
  ChevronRight,
  ExternalLink,
  UserRound,
} from 'lucide-react';

function OfficeBearerCard({ bearer }: { bearer: any }) {
  const [imageFailed, setImageFailed] = useState(false);
  const photoUrl = typeof bearer.image === 'string' ? bearer.image.trim() : '';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="w-28 h-28 rounded-full mx-auto mb-5 overflow-hidden border-[3px] border-royal-700 bg-slate-100 shadow-md">
        {photoUrl && !imageFailed ? (
          <img
            src={photoUrl}
            alt={`Official portrait of ${bearer.name}`}
            className="w-full h-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200 text-slate-500"
            role="img"
            aria-label={`Official photograph not available for ${bearer.name}`}
          >
            <UserRound className="w-12 h-12" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <h4 className="font-bold text-navy-900 text-base leading-tight mb-2">{bearer.name}</h4>
      <span className="inline-block px-3 py-1 rounded-full bg-royal-50 text-royal-800 text-xs font-bold">
        {bearer.designation}
      </span>
    </article>
  );
}

export default function AboutPage() {
  const [teamName, setTeamName] = useState('Team Sankalana');
  const [tenure, setTenure] = useState('2026–2028');
  const [officeBearers, setOfficeBearers] = useState<any[]>([]);
  const [managementCommittee, setManagementCommittee] = useState<any[]>([]);
  const [charterMembers, setCharterMembers] = useState<any[]>([]);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await fetch('/api/content');
        const data = await res.json();

        if (data.contents) {
          const bearerContent = data.contents.office_bearers_2026_2028;
          if (Array.isArray(bearerContent)) {
            setOfficeBearers(bearerContent);
          } else if (bearerContent && Array.isArray(bearerContent.officeBearers)) {
            setTeamName(bearerContent.teamName || 'Team Sankalana');
            setTenure(bearerContent.tenure || '2026–2028');
            setOfficeBearers(bearerContent.officeBearers);
          }

          if (Array.isArray(data.contents.management_committee_2026_2028)) {
            setManagementCommittee(data.contents.management_committee_2026_2028);
          }
          if (Array.isArray(data.contents.charter_members)) {
            setCharterMembers(data.contents.charter_members);
          }
        }
      } catch (error) {
        console.error('Failed to load association leadership content:', error);
      }
    };

    fetchContent();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header Banner */}
      <section className="bg-navy-900 text-white py-16 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 border border-slate-700 text-lime text-xs font-bold uppercase tracking-wider mb-4">
              Apex Industrial Representation
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
              About Harohalli Industrial Association
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              Established in 2008, HIA is the recognized apex representative organization uniting manufacturing,
              engineering, automotive, agro-processing, and allied enterprises in the KIADB Harohalli Industrial Area.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Anchor Navigation */}
      <div className="sticky top-20 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-4 py-3 text-xs sm:text-sm font-semibold">
          <a href="#history" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            History & Overview
          </a>
          <a href="#vision-mission" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            Vision & Mission
          </a>
          <a href="#objectives" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            Objectives
          </a>
          <a href="#achievements" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            Key Achievements
          </a>
          <a href="#office-bearers" className="text-royal-800 font-bold whitespace-nowrap py-1 border-b-2 border-royal-800">
            Office Bearers (2026–2028)
          </a>
          <a href="#management-committee" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            Management Committee
          </a>
          <a href="#charter-members" className="text-slate-600 hover:text-royal-800 whitespace-nowrap py-1">
            Charter Members
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        {/* 1. ASSOCIATION HISTORY */}
        <section id="history" className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-royal-100 text-royal-800 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Background</span>
              <h2 className="text-2xl sm:text-3xl font-black text-navy-900">Association History</h2>
            </div>
          </div>

          <div className="prose max-w-none text-slate-700 leading-relaxed space-y-4">
            <p>
              The **Harohalli Industrial Association (HIA)** was founded in 2008 by a consortium of visionary industrial pioneers
              who set up their initial manufacturing units during the Phase 1 development of the Karnataka Industrial Areas Development Board
              (KIADB) Harohalli Industrial Area.
            </p>
            <p>
              Situated strategically along National Highway 948 (Bangalore–Kanakapura road) in Ramanagara district, the industrial area
              rapidly expanded from an initial 600 acres to over 3,200 acres across three major phases. Recognizing the pressing need
              for coordinated representation with government agencies like BESCOM, KIADB, KSPCB, and the Department of Factories,
              the association was registered under the Karnataka Societies Registration Act.
            </p>
            <p>
              Today, HIA stands as the authoritative collective voice for over 450 enterprises, championing robust multi-axle freight roads,
              dedicated 66kV industrial power feeders, common hazardous waste containment, and continuous technical workforce skilling.
            </p>
          </div>
        </section>

        {/* 2. VISION & MISSION */}
        <section id="vision-mission" className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-royal-900 text-lime flex items-center justify-center mb-6 shadow">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-navy-900 mb-4">Our Vision</h3>
              <p className="text-slate-700 leading-relaxed">
                To transform Harohalli Industrial Area into South India’s most resilient, sustainable, and technologically
                advanced manufacturing hub—characterized by zero-downtime infrastructure, vibrant MSME competitiveness,
                and environmental stewardship.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-royal-800 font-bold">
              <span className="w-2 h-2 rounded-full bg-lime"></span> World-Class Industrial Ecosystem
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-navy-900 text-white flex items-center justify-center mb-6 shadow">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-navy-900 mb-4">Our Mission</h3>
              <ul className="space-y-3 text-slate-700 leading-relaxed text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0 mt-1" />
                  <span>Provide proactive liaison with state, central, and municipal authorities on industrial policies.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0 mt-1" />
                  <span>Advocate for quality 24/7 power, reliable water supply, and clean industrial storm drainage.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0 mt-1" />
                  <span>Foster peer-to-peer B2B vendor partnerships and joint procurement initiatives among members.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0 mt-1" />
                  <span>Ensure zero-accident safety practices and environmental compliance through specialized workshops.</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-navy-900 font-bold">
              <span className="w-2 h-2 rounded-full bg-royal-700"></span> Empowering 450+ Member Industries
            </div>
          </div>
        </section>

        {/* 3. OBJECTIVES */}
        <section id="objectives" className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Core Mandate</span>
            <h2 className="text-2xl sm:text-3xl font-black text-navy-900">Association Objectives</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-xl bg-lightBlue-50 border border-lightBlue-200">
              <h4 className="font-bold text-navy-900 mb-2">Policy Representation</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Represent member industries before KIADB, KSPCB, BESCOM, Commerce & Industries Department, and Ramanagara District Administration.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-lightBlue-50 border border-lightBlue-200">
              <h4 className="font-bold text-navy-900 mb-2">Infrastructure Development</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Monitor and upgrade arterial roads, truck parking facilities, streetlighting, industrial security checkpoints, and fire station readiness.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-lightBlue-50 border border-lightBlue-200">
              <h4 className="font-bold text-navy-900 mb-2">Workforce Skilling</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Partner with GTTC, NTTF, and technical polytechnics to supply trained machinists, safety officers, and quality engineers to local units.
              </p>
            </div>
          </div>
        </section>

        {/* 4. ACHIEVEMENTS */}
        <section id="achievements" className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-lime/20 text-lime-dark flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">Track Record</span>
              <h2 className="text-2xl sm:text-3xl font-black text-navy-900">Key Achievements</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
              <span className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-sm flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h4 className="font-bold text-navy-900 text-sm mb-1">Dedicated 66/11kV Substation Commissioning</h4>
                <p className="text-xs text-slate-600">
                  Successfully lobbied with KPTCL and BESCOM to establish an exclusive 66kV industrial substation in 2nd Phase, reducing feeder trips by 72%.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
              <span className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-sm flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h4 className="font-bold text-navy-900 text-sm mb-1">Harohalli Fire Station & Emergency Response Unit</h4>
                <p className="text-xs text-slate-600">
                  Secured land allotment from KIADB and expedited the establishment of a fully equipped round-the-clock industrial fire station with foam tender.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
              <span className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-sm flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h4 className="font-bold text-navy-900 text-sm mb-1">Common Effluent Treatment Pipeline Liaison</h4>
                <p className="text-xs text-slate-600">
                  Facilitated collective compliance for 60+ chemical and textile units by coordinating common CETP connectivity and zero liquid discharge monitoring.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
              <span className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-sm flex items-center justify-center shrink-0">
                4
              </span>
              <div>
                <h4 className="font-bold text-navy-900 text-sm mb-1">Industrial Security & CCTV Spine Network</h4>
                <p className="text-xs text-slate-600">
                  Deployed 48 high-definition ANPR cameras across all industrial access gates integrated directly with the Harohalli Police Station control desk.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. MEMBERS INFORMATION */}
        <div className="border-t-2 border-slate-200 pt-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-royal-800">
              Governance & Leadership
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-navy-900 tracking-tight mt-1">
              Members Information
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              The leadership body overseeing the executive management and governance of HIA.
              (Note: For the full company directory, visit the separate <Link href="/members" className="text-royal-700 underline font-semibold">Members Directory</Link>).
            </p>
          </div>

          {/* Sub-section A: Office Bearers 2026–2028 */}
          <section id="office-bearers" className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-2xl font-black text-navy-900">{teamName}</h3>
                <p className="text-sm font-semibold text-royal-800 mt-1">Office Bearers — {tenure}</p>
                <p className="text-xs text-slate-500 mt-1">Duly elected HIA leadership for the 2026–2028 term.</p>
              </div>
              <span className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-lg bg-lime/20 text-lime-dark border border-lime/30">
                Active Term: {tenure}
              </span>
            </div>

            {officeBearers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {officeBearers.map((bearer: any, idx: number) => (
                  <OfficeBearerCard key={`${bearer.designation}-${idx}`} bearer={bearer} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Office bearer information is currently unavailable.
              </div>
            )}
          </section>

          {/* Sub-section B: Management Committee 2026–2028 */}
          <section id="management-committee" className="mb-16">
            <div className="mb-6 pb-3 border-b border-slate-200">
              <h3 className="text-2xl font-black text-navy-900">Management Committee 2026–2028</h3>
              <p className="text-xs text-slate-500">Executive council members driving sector-specific sub-committees.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {managementCommittee.map((mc: any, idx: number) => (
                <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm">
                  <div className="w-10 h-10 rounded-lg bg-navy-900 text-lime font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-navy-900">{mc.name}</h4>
                    <p className="text-xs font-medium text-royal-700">{mc.role}</p>
                    <p className="text-xs text-slate-500">{mc.company}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Sub-section C: Charter Members */}
          <section id="charter-members" className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
            <div className="mb-6 pb-3 border-b border-slate-200">
              <h3 className="text-2xl font-black text-navy-900">Charter Members</h3>
              <p className="text-xs text-slate-500">Pioneering industries that founded and incorporated Harohalli Industrial Association in 2008.</p>
            </div>

            <div className="divide-y divide-slate-100">
              {charterMembers.map((cm: any, idx: number) => (
                <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-lime"></span>
                    <span className="font-bold text-navy-900 text-sm">{cm.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-500">{cm.sector}</span>
                    <span className="font-semibold text-royal-800 bg-royal-50 px-2 py-0.5 rounded">
                      {cm.year}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
