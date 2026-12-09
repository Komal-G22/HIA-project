'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Building2,
  MapPin,
  Globe,
  Mail,
  Phone,
  Calendar,
  Users,
  Briefcase,
  ArrowLeft,
  Send,
  CheckCircle,
  X,
  ShieldCheck,
} from 'lucide-react';

export default function CompanyProfilePage() {
  const params = useParams();
  const id = params?.id as string;

  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Inquiry Modal State
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderOrg, setSenderOrg] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  useEffect(() => {
    const fetchCompany = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/members/${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load profile.');
        setCompany(data.company);
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
        setCompany(null);
      } finally {
        setLoading(false);
      }
    };
    fetchCompany();
  }, [id]);

  const fetchCompany = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/members/${id}`);
      const data = await res.json();
      if (data.company) {
        setCompany(data.company);
      } else {
        setError(data.error || 'Company not found');
      }
    } catch {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingInquiry(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: senderName,
          email: senderEmail,
          phone: senderPhone,
          companyName: senderOrg,
          category: 'Business Support',
          subject: `Inquiry for ${company.name}: ${subject}`,
          message: `Inquiry addressed to Member: ${company.name} (${company.membershipNo})\n\n${message}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setInquirySuccess(true);
      } else {
        alert(data.error || 'Failed to submit inquiry');
      }
    } catch (err) {
      alert('Error submitting inquiry');
    } finally {
      setSubmittingInquiry(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-sm font-semibold text-slate-600">Loading member profile...</p>
        </div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-navy-900 mb-2">Member Details Coming Soon</h2>
          <p className="text-sm text-slate-500 mb-6">
            Detailed member profiles and company contact information will be available here soon. Please visit the Members Directory for updates.
          </p>
          <Link
            href="/members"
            className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white rounded-lg text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Members Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb Back */}
        <div className="mb-6">
          <Link
            href="/members"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:text-navy-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Members Directory
          </Link>
        </div>

        {/* Company Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-sm">
                <img
                  src={
                    company.logo ||
                    'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=200&auto=format&fit=crop&q=80'
                  }
                  alt={company.name}
                  data-no-translate="true"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-royal-50 text-royal-800 border border-royal-200" data-no-translate="true">
                    {company.membershipNo || 'HIA Member'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified Member
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-navy-900 leading-tight" data-no-translate="true">
                  {company.name}
                </h1>
                <p className="text-sm font-semibold text-royal-700 mt-1">{company.sector}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setInquirySuccess(false);
                setInquiryModalOpen(true);
              }}
              className="px-6 py-3 rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-sm transition-colors shadow-md flex items-center gap-2"
            >
              <Mail className="w-4 h-4 text-lime" />
              Contact & Inquiry
            </button>
          </div>
        </div>

        {/* Main Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Overview & Products */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <h2 className="text-lg font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Company Introduction
              </h2>
              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line">
                {company.description ||
                  `${company.name} is a premier enterprise based in KIADB Harohalli Industrial Area, operating under full statutory compliance with HIA membership.`}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <h2 className="text-lg font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Products & Services
              </h2>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed font-medium">
                {company.productsServices}
              </div>
            </div>

            {/* Published Opportunities */}
            {company.opportunities && company.opportunities.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
                <h2 className="text-lg font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                  Open Opportunities at {company.name}
                </h2>
                <div className="space-y-3">
                  {company.opportunities.map((opp: any) => (
                    <div
                      key={opp.id}
                      className="p-4 rounded-xl border border-slate-200 bg-lightBlue-50/50 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-100 px-2 py-0.5 rounded">
                          {opp.opportunityType}
                        </span>
                        <h4 className="font-bold text-navy-900 text-sm mt-1">{opp.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">{opp.location} • {opp.employmentType}</p>
                      </div>
                      <Link
                        href={`/opportunities/${opp.id}`}
                        className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-royal-900"
                      >
                        View & Apply
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Published Contact Details & Verification */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Published Contact Details
              </h3>
              <ul className="space-y-4 text-xs text-slate-700">
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-royal-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-navy-900 font-semibold mb-0.5">Factory Location:</strong>
                    <span data-no-translate="true">{company.address}</span>
                  </div>
                </li>

                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-royal-700 shrink-0" />
                  <div>
                    <strong className="block text-navy-900 font-semibold mb-0.5">Official Email:</strong>
                    <a href={`mailto:${company.contactEmail}`} className="text-royal-700 hover:underline">
                      {company.contactEmail}
                    </a>
                  </div>
                </li>

                <li className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-royal-700 shrink-0" />
                  <div>
                    <strong className="block text-navy-900 font-semibold mb-0.5">Telephone / Desk:</strong>
                    <span>{company.contactPhone}</span>
                  </div>
                </li>

                {company.website && (
                  <li className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-royal-700 shrink-0" />
                    <div>
                      <strong className="block text-navy-900 font-semibold mb-0.5">Website:</strong>
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-royal-700 hover:underline"
                      >
                        {company.website}
                      </a>
                    </div>
                  </li>
                )}
              </ul>

              <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
                <p>
                  * Private internal financial and management data is protected under HIA Privacy Guidelines.
                  Only authorized public contact coordinates are displayed.
                </p>
              </div>
            </div>

            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-2xl p-6">
              <h4 className="font-bold text-navy-900 text-sm mb-2">Need B2B Procurement Assistance?</h4>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Connect directly with {company.name}'s authorized industrial liaison representative or contact HIA Secretariat for assisted business matching.
              </p>
              <button
                onClick={() => {
                  setInquirySuccess(false);
                  setInquiryModalOpen(true);
                }}
                className="w-full py-2.5 rounded-lg bg-royal-700 hover:bg-royal-800 text-white text-xs font-bold transition-colors"
              >
                Send Direct Message
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Inquiry Modal */}
      {inquiryModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setInquiryModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {inquirySuccess ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-navy-900 mb-2">Inquiry Submitted Successfully</h3>
                <p className="text-xs text-slate-600 mb-6">
                  Your inquiry has been logged in the HIA member messaging desk and dispatched to {company.name}.
                </p>
                <button
                  onClick={() => setInquiryModalOpen(false)}
                  className="px-6 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-bold text-navy-900 mb-1">
                  Send Inquiry to {company.name}
                </h3>
                <p className="text-xs text-slate-500 mb-5">
                  Your message will be securely routed via the HIA Secretariat to the company’s authorized contact.
                </p>

                <form onSubmit={handleSendInquiry} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name *</label>
                      <input
                        type="text"
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Organization</label>
                      <input
                        type="text"
                        value={senderOrg}
                        onChange={(e) => setSenderOrg(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                        placeholder="Company Pvt. Ltd."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                        placeholder="john@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                        placeholder="+91 98450 00000"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                      placeholder="RFQ for Component Machining / Partnership"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                      placeholder="Please describe your requirements, specifications, or query..."
                    ></textarea>
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setInquiryModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingInquiry}
                      className="px-5 py-2 text-xs font-bold bg-navy-900 text-white rounded-lg hover:bg-royal-900 disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {submittingInquiry ? 'Sending...' : 'Submit Inquiry'}
                      <Send className="w-3.5 h-3.5" />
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
