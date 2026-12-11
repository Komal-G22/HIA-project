'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';
import {
  Briefcase,
  Building2,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  Users,
  CheckCircle2,
  ArrowLeft,
  Send,
  Upload,
  AlertCircle,
  X,
} from 'lucide-react';

export default function JobDetailPage() {
  const { errors: fieldErrors, validFields, validate, validateAll, getText } = useFieldValidation();
  const params = useParams();
  const id = params?.id as string;

  const [opp, setOpp] = useState<any>(null);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Application Modal State
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [experience, setExperience] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyError, setApplyError] = useState('');

  useEffect(() => {
    fetchOpportunity();
  }, [id]);

  const fetchOpportunity = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/opportunities/${id}`);
      const data = await res.json();
      if (data.opportunity) {
        setOpp(data.opportunity);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !validateAll({
        fullName: { value: fullName, rule: 'name' },
        email: { value: email, rule: 'email' },
        phone: { value: phone, rule: 'mobile' },
        experience: { value: experience, rule: 'experienceOptional' },
      })
    ) {
      setApplyError(getText('correctFields'));
      return;
    }
    setSubmitting(true);
    setApplyError('');

    try {
      const res = await fetch(`/api/opportunities/${id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: fullName,
          email,
          phone,
          experienceYears: experience,
          qualifications,
          resumeUrl: `/resumes/${resumeFileName || 'resume_uploaded.pdf'}`,
          additionalInfo,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setApplySuccess(true);
      } else {
        setApplyError(data.error || 'Failed to submit application');
      }
    } catch (err: any) {
      setApplyError(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-sm font-semibold text-slate-600">Loading opportunity details...</p>
        </div>
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-navy-900 mb-2">Opportunity Details Coming Soon</h2>
          <p className="text-sm text-slate-500 mb-6">
            Detailed opportunity information and online applications will be available here soon. Please visit the Opportunities page for updates.
          </p>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white rounded-lg text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Opportunities
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = new Date() > new Date(opp.applicationDeadline);

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb Back */}
        <div className="mb-6">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:text-navy-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Opportunities
          </Link>
        </div>

        {/* Opportunity Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-sm">
                {opp.company?.logo && failedLogoUrl !== opp.company.logo ? (
                  <img
                    src={opp.company.logo}
                    alt={`${opp.company?.name || 'Company'} logo`}
                    className="w-full h-full bg-white object-contain p-1"
                    onError={() => setFailedLogoUrl(opp.company.logo)}
                  />
                ) : (
                  <Building2 className="h-8 w-8 text-slate-400" aria-label={`${opp.company?.name || 'Company'} logo unavailable`} />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-lime-dark bg-lime/20 px-2.5 py-0.5 rounded border border-lime/30">
                    {opp.opportunityType}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {opp.employmentType}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-navy-900 leading-tight">
                  {opp.title}
                </h1>
                <Link
                  href={`/members/${opp.company?.id}`}
                  className="text-sm font-bold text-royal-700 hover:underline mt-1 inline-block"
                >
                  {opp.company?.name}
                </Link>
              </div>
            </div>

            <div>
              {isClosed ? (
                <span className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs inline-block">
                  Applications Closed
                </span>
              ) : (
                <button
                  onClick={() => {
                    setApplySuccess(false);
                    setApplyError('');
                    setApplyModalOpen(true);
                  }}
                  className="px-6 py-3 rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-sm transition-colors shadow-md flex items-center gap-2"
                >
                  <Send className="w-4 h-4 text-lime" />
                  Apply for this Position
                </button>
              )}
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-6 border-t border-slate-100 text-xs text-slate-600">
            <div>
              <span className="text-slate-400 block mb-0.5">Location</span>
              <strong className="text-navy-900 font-bold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-royal-700" /> {opp.location}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Salary Package</span>
              <strong className="text-navy-900 font-bold">
                {opp.salaryRange || 'Disclosed upon interview'}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Open Vacancies</span>
              <strong className="text-navy-900 font-bold">{opp.vacancies} Position(s)</strong>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Application Deadline</span>
              <strong className="text-navy-900 font-bold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-royal-700" />
                {new Date(opp.applicationDeadline).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </strong>
            </div>
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <h2 className="text-lg font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Job Description
              </h2>
              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line mb-6">
                {opp.description}
              </p>

              {opp.responsibilities && (
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-navy-900 mb-2">Key Responsibilities</h3>
                  <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-line">
                    {opp.responsibilities}
                  </p>
                </div>
              )}

              {opp.qualifications && (
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-navy-900 mb-2">Required Qualifications</h3>
                  <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-line">
                    {opp.qualifications}
                  </p>
                </div>
              )}

              {opp.skills && (
                <div>
                  <h3 className="text-sm font-bold text-navy-900 mb-2">Technical Skills & Software</h3>
                  <div className="flex flex-wrap gap-2">
                    {opp.skills.split(',').map((skill: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-lightBlue-50 border border-lightBlue-200 text-royal-900 font-medium text-xs"
                      >
                        {skill.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Company Snapshot */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 mb-4 pb-2 border-b border-slate-100">
                About the Hiring Employer
              </h3>
              <h4 className="font-bold text-navy-900 text-sm">{opp.company?.name}</h4>
              <p className="text-xs text-royal-700 font-semibold mb-2">{opp.company?.sector}</p>
              <p className="text-xs text-slate-600 line-clamp-4 mb-4">
                {opp.company?.description}
              </p>
              <Link
                href={`/members/${opp.company?.id}`}
                className="w-full py-2 block text-center rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-navy-900 text-xs font-bold transition-colors"
              >
                View Full Company Profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Application Submission Modal */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setApplyModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {applySuccess ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">Application Submitted!</h3>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mb-6">
                  Your application and resume have been dispatched to the HR team at {opp.company?.name}.
                </p>
                <button
                  onClick={() => setApplyModalOpen(false)}
                  className="px-6 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-bold text-navy-900 mb-1">
                  Apply for {opp.title}
                </h3>
                <p className="text-xs text-slate-500 mb-5">
                  Posting Company: <strong className="text-navy-900">{opp.company?.name}</strong>
                </p>

                {applyError && (
                  <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{applyError}</span>
                  </div>
                )}

                <form onSubmit={handleApply} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => { setFullName(e.target.value); validate('fullName', e.target.value, 'name'); }}
                      onBlur={() => validate('fullName', fullName, 'name')}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      placeholder="e.g. Naveen Prakash"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.fullName ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.fullName} valid={validFields.fullName} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        maxLength={254}
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); validate('email', e.target.value, 'email'); }}
                        onBlur={() => validate('email', email, 'email')}
                        aria-invalid={Boolean(fieldErrors.email)}
                        placeholder="naveen@example.com"
                        className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.email ? 'border-red-500' : 'border-slate-300'}`}
                      />
                      <FieldValidationMessage error={fieldErrors.email} valid={validFields.email} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Phone *</label>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        minLength={10}
                        maxLength={16}
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value); validate('phone', e.target.value, 'mobile'); }}
                        onBlur={() => validate('phone', phone, 'mobile')}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        placeholder="+91 97412 00000"
                        className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.phone ? 'border-red-500' : 'border-slate-300'}`}
                      />
                      <FieldValidationMessage error={fieldErrors.phone} valid={validFields.phone} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Total Experience</label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        step={1}
                        inputMode="numeric"
                        value={experience}
                        onChange={(e) => { setExperience(e.target.value); validate('experience', e.target.value, 'experienceOptional'); }}
                        onBlur={() => validate('experience', experience, 'experienceOptional')}
                        aria-invalid={Boolean(fieldErrors.experience)}
                        placeholder="e.g. 4"
                        className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.experience ? 'border-red-500' : 'border-slate-300'}`}
                      />
                      <FieldValidationMessage error={fieldErrors.experience} valid={validFields.experience} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Highest Qualification</label>
                      <input
                        type="text"
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                        placeholder="e.g. Diploma / B.E."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Upload Resume / CV (PDF or DOCX) *
                    </label>
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setResumeFileName(e.target.files[0].name);
                          }
                        }}
                        className="text-xs text-slate-500"
                      />
                      {resumeFileName && (
                        <p className="text-xs font-bold text-royal-700 mt-1">
                          Selected: {resumeFileName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Additional Information / Cover Note
                    </label>
                    <textarea
                      rows={3}
                      value={additionalInfo}
                      onChange={(e) => setAdditionalInfo(e.target.value)}
                      placeholder="Highlight relevant certifications, toolroom experience, or notice period..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    ></textarea>
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setApplyModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {submitting ? 'Submitting...' : 'Send Application'}
                      <Send className="w-3.5 h-3.5 text-lime" />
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
