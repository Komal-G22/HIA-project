'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Users,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  X,
  Send,
  Download,
  AlertCircle,
} from 'lucide-react';

export default function MemberOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Post modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [opportunityType, setOpportunityType] = useState('JOB');
  const [industrySector, setIndustrySector] = useState('Manufacturing & Heavy Machinery');
  const [location, setLocation] = useState('Harohalli Industrial Area, Ramanagara');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [skills, setSkills] = useState('');
  const [experience, setExperience] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [vacancies, setVacancies] = useState('1');
  const [applicationDeadline, setApplicationDeadline] = useState('2026-12-15');
  const [posting, setPosting] = useState(false);
  const [postSuccess, setPostSuccess] = useState(false);

  useEffect(() => {
    fetchMyOpportunities();
  }, []);

  const fetchMyOpportunities = async () => {
    setLoading(true);
    try {
      const authRes = await fetch('/api/auth/me');
      const auth = await authRes.json();
      if (auth.user?.companyId) {
        const res = await fetch('/api/opportunities');
        const data = await res.json();
        if (data.opportunities) {
          const myOpps = data.opportunities.filter((o: any) => o.company?.id === auth.user.companyId);
          setOpportunities(myOpps);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePostOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosting(true);

    try {
      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          opportunityType,
          industrySector,
          location,
          employmentType,
          description,
          responsibilities,
          qualifications,
          skills,
          experience,
          salaryRange,
          vacancies: parseInt(vacancies),
          applicationDeadline,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPostSuccess(true);
        fetchMyOpportunities();
      } else {
        alert(data.error || 'Failed to post vacancy');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Manage Vacancies & Recruitment
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish openings for engineers, machinists, apprentices, and safety personnel to the public portal.
          </p>
        </div>

        <button
          onClick={() => {
            setPostSuccess(false);
            setModalOpen(true);
          }}
          className="px-5 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4 text-lime" />
          Post New Vacancy
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading company vacancies...</p>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy-900 mb-1">No Active Job Postings</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
            Your company has not published any openings or apprenticeships yet.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold"
          >
            Create First Listing
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-lime-dark bg-lime/20 px-2.5 py-0.5 rounded border border-lime/30">
                    {opp.opportunityType}
                  </span>
                  <h3 className="text-lg font-bold text-navy-900 mt-1">{opp.title}</h3>
                </div>
                <div className="text-xs text-slate-500">
                  Deadline: {new Date(opp.applicationDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{opp.description}</p>

              <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{opp.vacancies} Vacancy • {opp.employmentType}</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Status: Published & Active
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* POST VACANCY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {postSuccess ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">Vacancy Published!</h3>
                <p className="text-xs text-slate-600 mb-6">
                  The listing is now publicly visible on the HIA Opportunities board.
                </p>
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-6 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-bold text-navy-900 mb-4">
                  Publish Industrial Vacancy
                </h3>

                <form onSubmit={handlePostOpportunity} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Position / Job Title *</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. CNC Machine Maintenance Engineer"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Opportunity Type</label>
                      <select
                        value={opportunityType}
                        onChange={(e) => setOpportunityType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="JOB">Full Job</option>
                        <option value="INTERNSHIP">Internship</option>
                        <option value="APPRENTICESHIP">Apprenticeship</option>
                        <option value="TRAINING">Technical Training</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Employment Type</label>
                      <select
                        value={employmentType}
                        onChange={(e) => setEmploymentType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Apprenticeship">Apprenticeship</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Salary Range</label>
                      <input
                        type="text"
                        value={salaryRange}
                        onChange={(e) => setSalaryRange(e.target.value)}
                        placeholder="e.g. ₹4.5L - ₹6.5L P.A."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Application Deadline</label>
                      <input
                        type="date"
                        required
                        value={applicationDeadline}
                        onChange={(e) => setApplicationDeadline(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Job Description *</label>
                    <textarea
                      required
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Outline duties, role expectations, and factory working conditions..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    ></textarea>
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={posting}
                      className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50"
                    >
                      {posting ? 'Publishing...' : 'Publish Vacancy'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
