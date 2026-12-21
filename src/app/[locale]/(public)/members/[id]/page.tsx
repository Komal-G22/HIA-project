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
import CompanyProfileHeader, { type CompanyProfile } from '@/frontend/components/company/CompanyProfileHeader';
import CompanyOverview from '@/frontend/components/company/CompanyOverview';
import CompanyProfileEditor from '@/frontend/components/company/CompanyProfileEditor';

export default function CompanyProfilePage() {
  const params = useParams();
  const id = params?.id as string;

  const [company, setCompany] = useState<any>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);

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
      setLoadError(false);
      try {
        const res = await fetch(`/api/members/${encodeURIComponent(id)}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Failed to load profile.');
          setLoadError(res.status >= 500);
          setCompany(null);
          return;
        }
        setCompany(data.company);
        setCanEdit(Boolean(data.canEdit));
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
        setCompany(null);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchCompany();
  }, [id]);

  const fetchCompany = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch(`/api/members/${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load profile.');
        setLoadError(res.status >= 500);
        setCompany(null);
      } else if (data.company) {
        setError('');
        setCompany(data.company);
      } else {
        setError(data.error || 'Company not found');
        setCompany(null);
      }
    } catch {
      setError('Failed to load profile');
      setCompany(null);
      setLoadError(true);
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
          <h2 className="text-lg font-bold text-navy-900 mb-2">
            {loadError ? 'Member profile is temporarily unavailable' : 'Member Details Coming Soon'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {loadError
              ? 'We could not load this member profile right now. Please try again later.'
              : 'Detailed member profiles and company contact information will be available here soon. Please visit the Members Directory for updates.'}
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

  const openInquiry = () => {
    setInquirySuccess(false);
    setInquiryModalOpen(true);
  };

  const contactButton = (
    <button
      type="button"
      onClick={openInquiry}
      className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2 text-sm font-bold text-white hover:bg-royal-900"
    >
      <Mail className="h-4 w-4 text-lime" /> Contact Company
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <Link
          href="/members"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Members Directory
        </Link>

        {canEdit && (company.isPublic === false || company.status !== 'ACTIVE') && (
          <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Only you and HIA administrators can see this page. It will appear in the public Members Directory once
            the HIA Secretariat lists it.
          </div>
        )}

        <CompanyProfileHeader
          company={company as CompanyProfile}
          canEdit={canEdit}
          onEdit={() => setEditing(true)}
          secondaryAction={contactButton}
        />

        <CompanyOverview
          company={company as CompanyProfile}
          canEdit={canEdit}
          onEdit={() => setEditing(true)}
          aside={
            canEdit ? undefined : (
              <section className="rounded-2xl border border-lightBlue-200 bg-lightBlue-50 p-5 sm:p-6">
                <h2 className="mb-2 text-sm font-bold text-navy-900">Interested in working with {company.name}?</h2>
                <p className="mb-4 text-xs leading-relaxed text-slate-600">
                  Send a business inquiry. It is delivered through the HIA Secretariat.
                </p>
                <button
                  type="button"
                  onClick={openInquiry}
                  className="w-full rounded-lg bg-royal-700 py-2.5 text-xs font-bold text-white hover:bg-royal-800"
                >
                  Send inquiry
                </button>
              </section>
            )
          }
        />
      </div>

      {editing && (
        <CompanyProfileEditor
          company={company as CompanyProfile}
          onClose={() => setEditing(false)}
          onSaved={(updated) => setCompany(updated)}
        />
      )}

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
