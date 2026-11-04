'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Info,
  Clock,
  HelpCircle,
} from 'lucide-react';

export default function JoinHIAPage() {
  const router = useRouter();

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [industryType, setIndustryType] = useState('Manufacturing & Heavy Machinery');
  const [registrationDetails, setRegistrationDetails] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [representativeDesignation, setRepresentativeDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Documents state
  const [docCompanyReg, setDocCompanyReg] = useState<File | null>(null);
  const [docGST, setDocGST] = useState<File | null>(null);
  const [docRepID, setDocRepID] = useState<File | null>(null);
  const [docBrochure, setDocBrochure] = useState<File | null>(null);
  const [docOther, setDocOther] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState<any>(null);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: File | null) => void
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds the 5MB limit. Please upload a smaller file.');
        return;
      }
      setter(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!termsAccepted) {
      setError('Please review and accept the HIA Membership Terms & Conditions to proceed.');
      return;
    }

    if (!docCompanyReg) {
      setError('Please upload your Company Registration Certificate (mandatory document).');
      return;
    }

    setSubmitting(true);

    try {
      // Build documents payload
      const documentsPayload = [
        {
          docType: 'COMPANY_REGISTRATION',
          fileName: docCompanyReg.name,
          fileUrl: `/uploads/${docCompanyReg.name}`,
          fileSize: docCompanyReg.size,
        },
      ];

      if (docGST) {
        documentsPayload.push({
          docType: 'GST_CERTIFICATE',
          fileName: docGST.name,
          fileUrl: `/uploads/${docGST.name}`,
          fileSize: docGST.size,
        });
      }
      if (docRepID) {
        documentsPayload.push({
          docType: 'REP_ID_PROOF',
          fileName: docRepID.name,
          fileUrl: `/uploads/${docRepID.name}`,
          fileSize: docRepID.size,
        });
      }
      if (docBrochure) {
        documentsPayload.push({
          docType: 'COMPANY_PROFILE',
          fileName: docBrochure.name,
          fileUrl: `/uploads/${docBrochure.name}`,
          fileSize: docBrochure.size,
        });
      }
      if (docOther) {
        documentsPayload.push({
          docType: 'OTHER',
          fileName: docOther.name,
          fileUrl: `/uploads/${docOther.name}`,
          fileSize: docOther.size,
        });
      }

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          companyAddress,
          industryType,
          registrationDetails,
          representativeName,
          representativeDesignation,
          email,
          phone,
          businessDescription,
          documents: documentsPayload,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessResult(data);
      } else {
        setError(data.error || 'Failed to submit application');
      }
    } catch (err: any) {
      setError(err.message || 'Error submitting application');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Header */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              New Member Enterprise Enrolment
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              Apply for HIA Membership
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Industrial enterprises operating in KIADB Harohalli Phases 1, 2, and 3 are invited to join
              the Harohalli Industrial Association to participate in collective representation and services.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 w-full">
        {/* Workflow Explainer Cards */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-10">
          <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 mb-4 pb-2 border-b border-slate-100 flex items-center justify-between">
            <span>Membership Application & Approval Workflow</span>
            <span className="text-royal-700 text-xs font-semibold lowercase">step-by-step procedure</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-navy-900 text-lime font-bold text-[11px] flex items-center justify-center mb-2">1</span>
              <strong className="block text-navy-900 font-bold mb-1">Submit Application</strong>
              <p className="text-slate-500 text-[11px]">Fill company details and upload required statutory certificates.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-navy-900 text-lime font-bold text-[11px] flex items-center justify-center mb-2">2</span>
              <strong className="block text-navy-900 font-bold mb-1">Secretariat Scrutiny</strong>
              <p className="text-slate-500 text-[11px]">HIA review team inspects company registration & KIADB plot allotment.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-navy-900 text-lime font-bold text-[11px] flex items-center justify-center mb-2">3</span>
              <strong className="block text-navy-900 font-bold mb-1">Fee Payment</strong>
              <p className="text-slate-500 text-[11px]">Upon approval, complete the annual membership fee payment securely.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-lime text-navy-900 font-bold text-[11px] flex items-center justify-center mb-2">4</span>
              <strong className="block text-navy-900 font-bold mb-1">Activation & ID</strong>
              <p className="text-slate-500 text-[11px]">Receive HIA Membership Number and access member privileges.</p>
            </div>
          </div>
        </div>

        {/* Main Application Form Container */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          {successResult ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-black text-navy-900 mb-2">Membership Application Submitted!</h2>
              <p className="text-xs text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                Your application has been received and registered under status <strong>Pending Review</strong>.
                Please save your unique Reference Number below to check progress:
              </p>

              <div className="inline-block px-6 py-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-lg font-black text-royal-800 mb-8">
                {successResult.referenceNo}
              </div>

              <div className="flex flex-wrap justify-center gap-4">
                <Link
                  href={`/application-status?ref=${successResult.referenceNo}`}
                  className="px-6 py-3 rounded-xl bg-royal-700 hover:bg-royal-800 text-white font-bold text-xs transition-colors shadow"
                >
                  Track Application Status Online
                </Link>
                <Link
                  href="/"
                  className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                >
                  Back to Homepage
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* SECTION A: COMPANY DETAILS */}
              <div>
                <h3 className="text-base font-bold text-navy-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-royal-700" />
                  Section A: Company & Factory Details
                </h3>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Company / Industry Name *</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Apex Precision Engineering Pvt. Ltd."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Industry Sector *</label>
                      <select
                        value={industryType}
                        onChange={(e) => setIndustryType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
                      >
                        <option value="Manufacturing & Heavy Machinery">Manufacturing & Heavy Machinery</option>
                        <option value="Engineering & Fabrication">Engineering & Fabrication</option>
                        <option value="Automotive & Auto Components">Automotive & Auto Components</option>
                        <option value="Food & Beverage">Food & Beverage</option>
                        <option value="Logistics & Supply Chain">Logistics & Supply Chain</option>
                        <option value="IT, Telecom & Digital">IT, Telecom & Digital</option>
                        <option value="Chemicals & Packaging">Chemicals & Packaging</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Factory Address in KIADB Harohalli * (Include Plot No. & Phase)
                    </label>
                    <input
                      type="text"
                      required
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      placeholder="e.g. Plot No. 84, 2nd Phase, KIADB Harohalli Industrial Area, Ramanagara - 562112"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Statutory Registration Details (CIN / LLPIN / Udyam MSME Number)
                    </label>
                    <input
                      type="text"
                      value={registrationDetails}
                      onChange={(e) => setRegistrationDetails(e.target.value)}
                      placeholder="e.g. CIN: U28100KA2024PTC123456 or UDYAM-KR-03-0012345"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION B: AUTHORIZED REPRESENTATIVE */}
              <div>
                <h3 className="text-base font-bold text-navy-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-royal-700" />
                  Section B: Authorized Company Representative
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Representative Full Name *</label>
                    <input
                      type="text"
                      required
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="e.g. Suresh Gowda"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Designation *</label>
                    <input
                      type="text"
                      required
                      value={representativeDesignation}
                      onChange={(e) => setRepresentativeDesignation(e.target.value)}
                      placeholder="e.g. Managing Director / Partner / Plant Head"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Official Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="contact@company.com"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Official Mobile / Direct Phone *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98450 00000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Description & Manufacturing Capabilities</label>
                  <textarea
                    rows={3}
                    value={businessDescription}
                    onChange={(e) => setBusinessDescription(e.target.value)}
                    placeholder="Briefly state products manufactured, machinery installed, and plant capacity..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                  ></textarea>
                </div>
              </div>

              {/* SECTION C: REQUIRED DOCUMENTS UPLOAD (Section 10.B requirement) */}
              <div>
                <div className="mb-4 pb-2 border-b border-slate-100">
                  <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-royal-700" />
                    Required Documents
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload official statutory files. Formats: PDF, JPG, PNG (Max 5MB each).
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Doc 1: Company Registration Certificate */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        1. Company Registration Certificate * (Mandatory)
                      </span>
                      <p className="text-[11px] text-slate-500">Certificate of Incorporation, Partnership Deed, or MSME Udyam.</p>
                      {docCompanyReg && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docCompanyReg.name} ({(docCompanyReg.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className="cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border border-slate-300 shrink-0">
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setDocCompanyReg)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Doc 2: GST Registration */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        2. GST Registration Certificate (GSTIN)
                      </span>
                      <p className="text-[11px] text-slate-500">Government GST certificate copy showing Harohalli principal address.</p>
                      {docGST && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docGST.name} ({(docGST.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className="cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border border-slate-300 shrink-0">
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setDocGST)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Doc 3: Representative ID Proof */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        3. Authorised Representative ID Proof
                      </span>
                      <p className="text-[11px] text-slate-500">Aadhaar Card, Passport, or PAN card of director / authorized signatory.</p>
                      {docRepID && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docRepID.name} ({(docRepID.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className="cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border border-slate-300 shrink-0">
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setDocRepID)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Doc 4: Company Profile / Brochure */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        4. Company Profile / Capabilities Brochure
                      </span>
                      <p className="text-[11px] text-slate-500">Corporate deck or product catalogue for the HIA Members Directory.</p>
                      {docBrochure && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docBrochure.name} ({(docBrochure.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className="cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border border-slate-300 shrink-0">
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setDocBrochure)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* TERMS & CONDITIONS CHECKBOX */}
              <div className="pt-4 border-t border-slate-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-royal-700 focus:ring-royal-700"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    I hereby certify that all information submitted is accurate and represents an active enterprise operating in KIADB Harohalli.
                    I agree to abide by the bylaws, rules, and circulars of Harohalli Industrial Association (HIA).
                    I acknowledge that membership approval is subject to Secretariat scrutiny and verification of annual membership dues.
                  </span>
                </label>
              </div>

              {/* SUBMIT BUTTON */}
              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-xl bg-lime hover:bg-lime-light text-navy-900 font-black text-sm transition-colors shadow-lg shadow-lime/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? 'Submitting Application...' : 'Submit Membership Application'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
