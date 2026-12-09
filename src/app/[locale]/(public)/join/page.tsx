'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { upload } from '@vercel/blob/client';
import {
  FieldValidationMessage,
  useFieldValidation,
  type FieldRule,
} from '@/components/forms/validation';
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

type DocumentErrorKey = '' | 'requiredDocument' | 'invalidDocument';
type ValidationSummaryItem = {
  fieldId: string;
  label: string;
  message: string;
};

export default function JoinHIAPage() {
  const router = useRouter();
  const {
    errors: fieldErrors,
    validFields,
    validate,
    validateAll,
    getError,
    getText,
  } = useFieldValidation();

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [industryType, setIndustryType] = useState('Manufacturing & Heavy Machinery');
  const [registrationDetails, setRegistrationDetails] = useState('');
  const [gstin, setGstin] = useState('');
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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState<any>(null);
  const [documentErrors, setDocumentErrors] = useState<Record<string, DocumentErrorKey>>({});
  const [termsError, setTermsError] = useState('');
  const [validationItems, setValidationItems] = useState<ValidationSummaryItem[]>([]);
  const [validationPopupOpen, setValidationPopupOpen] = useState(false);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: string,
    setter: (file: File | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
      file.size < 1 ||
      file.size > 5 * 1024 * 1024
    ) {
      setDocumentErrors((current) => ({
        ...current,
        [field]: 'invalidDocument',
      }));
      e.target.value = '';
      return;
    }
    setter(file);
    setDocumentErrors((current) => ({ ...current, [field]: '' }));
  };

  const reviewAndCorrect = () => {
    const firstInvalidField = validationItems[0]?.fieldId;
    setValidationPopupOpen(false);
    if (!firstInvalidField) return;

    window.requestAnimationFrame(() => {
      const element = document.getElementById(firstInvalidField);
      if (!(element instanceof HTMLElement)) return;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.focus({ preventScroll: true });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const fields: Array<{
      key: string;
      fieldId: string;
      label: string;
      value: unknown;
      rule: FieldRule;
    }> = [
      { key: 'companyName', fieldId: 'companyName', label: getText('companyNameLabel'), value: companyName, rule: 'company' },
      { key: 'companyAddress', fieldId: 'companyAddress', label: getText('companyAddressLabel'), value: companyAddress, rule: 'address' },
      { key: 'industryType', fieldId: 'industryType', label: getText('industryTypeLabel'), value: industryType, rule: 'required' },
      { key: 'representativeName', fieldId: 'representativeName', label: getText('representativeNameLabel'), value: representativeName, rule: 'name' },
      { key: 'representativeDesignation', fieldId: 'representativeDesignation', label: getText('representativeDesignationLabel'), value: representativeDesignation, rule: 'name' },
      { key: 'email', fieldId: 'email', label: getText('emailLabel'), value: email, rule: 'email' },
      { key: 'phone', fieldId: 'phone', label: getText('phoneLabel'), value: phone, rule: 'mobile' },
      { key: 'gstin', fieldId: 'gstin', label: getText('gstinLabel'), value: gstin, rule: 'gstinOptional' },
    ];
    const fieldsToValidate: Record<string, { value: unknown; rule: FieldRule }> = {};
    for (const field of fields) {
      fieldsToValidate[field.key] = { value: field.value, rule: field.rule };
    }
    const fieldsValid = validateAll(fieldsToValidate);
    const nextValidationItems: ValidationSummaryItem[] = fields.flatMap((field) => {
      const message = getError(field.value, field.rule);
      return message ? [{ fieldId: field.fieldId, label: field.label, message }] : [];
    });

    const nextTermsError = termsAccepted ? '' : getText('requiredField');
    setTermsError(nextTermsError);
    if (nextTermsError) {
      nextValidationItems.push({
        fieldId: 'termsAccepted',
        label: getText('termsAcceptanceLabel'),
        message: nextTermsError,
      });
    }

    const fileEntries = [
      ['COMPANY_REGISTRATION', docCompanyReg, 'companyRegistration', 'companyRegistrationDocumentLabel'],
      ['GST_CERTIFICATE', docGST, 'gstCertificate', 'gstCertificateDocumentLabel'],
      ['REP_ID_PROOF', docRepID, 'representativeId', 'representativeIdDocumentLabel'],
      ['COMPANY_PROFILE', docBrochure, 'companyProfile', 'companyProfileDocumentLabel'],
    ] as const;
    const nextDocumentErrors: Record<string, DocumentErrorKey> = {};
    for (const [, file, key, labelKey] of fileEntries) {
      const documentError = !file
        ? 'requiredDocument'
        : documentErrors[key] || '';
      nextDocumentErrors[key] = documentError;
      if (documentError) {
        nextValidationItems.push({
          fieldId: key,
          label: getText(labelKey),
          message: getText(documentError),
        });
      }
    }
    setDocumentErrors(nextDocumentErrors);

    if (!fieldsValid || nextValidationItems.length > 0) {
      setValidationItems(nextValidationItems);
      setValidationPopupOpen(true);
      return;
    }

    setValidationItems([]);
    setValidationPopupOpen(false);
    setSubmitting(true);
    try {
      const files = fileEntries;
      const documents = [];
      for (let index = 0; index < files.length; index += 1) {
        const [docType, file, field] = files[index];
        if (!file) continue;
        const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, '-').slice(-160);
        const blob = await upload(
          `hia-membership-documents/${crypto.randomUUID()}/${docType}-${safeName}`,
          file,
          {
            access: 'private',
            handleUploadUrl: '/api/applications/documents/upload',
            contentType: file.type,
            clientPayload: JSON.stringify({ email: email.trim().toLowerCase(), docType }),
            onUploadProgress: ({ percentage }) => {
              setUploadProgress(Math.round(((index + percentage / 100) / files.length) * 100));
            },
          }
        );
        documents.push({
          docType,
          fileName: file.name,
          fileUrl: blob.url,
          fileSize: file.size,
        });
        setDocumentErrors((current) => ({ ...current, [field]: '' }));
      }

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          companyAddress,
          industryType,
          registrationDetails,
          gstin: gstin.trim().toUpperCase(),
          representativeName,
          representativeDesignation,
          email,
          phone,
          businessDescription,
          termsAccepted,
          documents,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit membership application.');
      setSuccessResult(data);
    } catch (err: any) {
      const message =
        typeof err?.message === 'string' ? err.message : '';
      setError(
        /failed to\s+retrieve the client token/i.test(message)
          ? getText('privateUploadUnavailable')
          : message || 'Unable to submit membership application.'
      );
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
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
              <h2 className="text-2xl font-black text-navy-900 mb-2">{getText('applicationSubmitted')}</h2>
              <p className="text-xs text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                {getText('applicationSuccessDescription')}
              </p>

              <div className="inline-block px-6 py-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-lg font-black text-royal-800 mb-8">
                <span className="sr-only">{getText('applicationReferenceLabel')}: </span>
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
            <>
            {validationPopupOpen && validationItems.length > 0 && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-900/60 p-4">
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="membership-validation-title"
                  aria-describedby="membership-validation-description"
                  className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                >
                  <h2
                    id="membership-validation-title"
                    className="text-lg font-black text-navy-900"
                  >
                    {getText('validationSummaryTitle')}
                  </h2>
                  <p
                    id="membership-validation-description"
                    className="mt-2 text-sm text-slate-600"
                  >
                    {getText('validationSummaryDescription')}
                  </p>
                  <ul className="mt-4 max-h-[50vh] space-y-3 overflow-y-auto">
                    {validationItems.map((item) => (
                      <li
                        key={item.fieldId}
                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm"
                      >
                        <p className="font-bold text-red-900">{item.label}</p>
                        <p className="mt-1 text-red-800">{item.message}</p>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={reviewAndCorrect}
                    className="mt-5 w-full rounded-lg bg-royal-700 px-4 py-3 text-sm font-bold text-white hover:bg-royal-800 focus:outline-none focus:ring-2 focus:ring-royal-700 focus:ring-offset-2"
                  >
                    {getText('reviewAndCorrect')}
                  </button>
                </section>
              </div>
            )}
            <form noValidate onSubmit={handleSubmit} className="space-y-8">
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
                        id="companyName"
                        type="text"
                        required
                        minLength={2}
                        maxLength={200}
                        value={companyName}
                        onChange={(e) => {
                          setCompanyName(e.target.value);
                          validate('companyName', e.target.value, 'company');
                        }}
                        onBlur={() => validate('companyName', companyName, 'company')}
                        aria-invalid={Boolean(fieldErrors.companyName)}
                        placeholder="e.g. Apex Precision Engineering Pvt. Ltd."
                        className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.companyName ? 'border-red-500' : 'border-slate-300'}`}
                      />
                      <FieldValidationMessage error={fieldErrors.companyName} valid={validFields.companyName} />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Industry Sector *</label>
                      <select
                        id="industryType"
                        required
                        value={industryType}
                        onChange={(e) => setIndustryType(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.industryType)}
                        className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 bg-white ${fieldErrors.industryType ? 'border-red-500' : 'border-slate-300'}`}
                      >
                        <option value="Manufacturing & Heavy Machinery">Manufacturing & Heavy Machinery</option>
                        <option value="Engineering & Fabrication">Engineering & Fabrication</option>
                        <option value="Automotive & Auto Components">Automotive & Auto Components</option>
                        <option value="Food & Beverage">Food & Beverage</option>
                        <option value="Logistics & Supply Chain">Logistics & Supply Chain</option>
                        <option value="IT, Telecom & Digital">IT, Telecom & Digital</option>
                        <option value="Chemicals & Packaging">Chemicals & Packaging</option>
                      </select>
                      <FieldValidationMessage error={fieldErrors.industryType} valid={validFields.industryType} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Factory Address in KIADB Harohalli * (Include Plot No. & Phase)
                    </label>
                    <input
                      id="companyAddress"
                      type="text"
                      required
                      maxLength={1000}
                      value={companyAddress}
                      onChange={(e) => {
                        setCompanyAddress(e.target.value);
                        validate('companyAddress', e.target.value, 'address');
                      }}
                      onBlur={() => validate('companyAddress', companyAddress, 'address')}
                      aria-invalid={Boolean(fieldErrors.companyAddress)}
                      placeholder="e.g. Plot No. 84, 2nd Phase, KIADB Harohalli Industrial Area, Ramanagara - 562112"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.companyAddress ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.companyAddress} valid={validFields.companyAddress} />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Statutory Registration Details (CIN / LLPIN / Udyam MSME Number)
                    </label>
                    <input
                      id="registrationDetails"
                      type="text"
                      maxLength={200}
                      value={registrationDetails}
                      onChange={(e) => setRegistrationDetails(e.target.value)}
                      placeholder="e.g. CIN: U28100KA2024PTC123456 or UDYAM-KR-03-0012345"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (if applicable)</label>
                    <input
                      id="gstin"
                      type="text"
                      value={gstin}
                      maxLength={15}
                      autoCapitalize="characters"
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase();
                        setGstin(value);
                        validate('gstin', value, 'gstinOptional');
                      }}
                      onBlur={() => validate('gstin', gstin, 'gstinOptional')}
                      aria-invalid={Boolean(fieldErrors.gstin)}
                      placeholder="15-character GSTIN"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.gstin ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.gstin} valid={validFields.gstin} />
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
                      id="representativeName"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={representativeName}
                      onChange={(e) => {
                        setRepresentativeName(e.target.value);
                        validate('representativeName', e.target.value, 'name');
                      }}
                      onBlur={() => validate('representativeName', representativeName, 'name')}
                      aria-invalid={Boolean(fieldErrors.representativeName)}
                      placeholder="e.g. Suresh Gowda"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.representativeName ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.representativeName} valid={validFields.representativeName} />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Designation *</label>
                    <input
                      id="representativeDesignation"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={representativeDesignation}
                      onChange={(e) => {
                        setRepresentativeDesignation(e.target.value);
                        validate('representativeDesignation', e.target.value, 'name');
                      }}
                      onBlur={() => validate('representativeDesignation', representativeDesignation, 'name')}
                      aria-invalid={Boolean(fieldErrors.representativeDesignation)}
                      placeholder="e.g. Managing Director / Partner / Plant Head"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.representativeDesignation ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.representativeDesignation} valid={validFields.representativeDesignation} />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Official Email Address *</label>
                    <input
                      id="email"
                      type="email"
                      required
                      maxLength={254}
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        validate('email', e.target.value, 'email');
                      }}
                      onBlur={() => validate('email', email, 'email')}
                      aria-invalid={Boolean(fieldErrors.email)}
                      placeholder="contact@company.com"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.email ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.email} valid={validFields.email} />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Official Mobile / Direct Phone *</label>
                    <input
                      id="phone"
                      type="tel"
                      required
                      inputMode="numeric"
                      minLength={10}
                      maxLength={16}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        validate('phone', e.target.value, 'mobile');
                      }}
                      onBlur={() => validate('phone', phone, 'mobile')}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      placeholder="+91 98450 00000"
                      className={`w-full px-3 py-2 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.phone ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.phone} valid={validFields.phone} />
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
                    All four documents are mandatory. Formats: PDF, JPG, PNG (Max 5MB each).
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Doc 1: Company Registration Certificate */}
                  <div className={`p-4 rounded-xl border bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${documentErrors.companyRegistration ? 'border-red-500' : 'border-slate-200'}`}>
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
                    <label className={`cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border shrink-0 ${documentErrors.companyRegistration ? 'border-red-500' : 'border-slate-300'}`}>
                      <span>{getText(docCompanyReg ? 'replaceFile' : 'chooseFile')}</span>
                      <input
                        id="companyRegistration"
                        type="file"
                        required
                        accept=".pdf,.jpg,.jpeg,.png"
                        aria-invalid={Boolean(documentErrors.companyRegistration)}
                        aria-describedby="companyRegistration-error"
                        onChange={(e) => handleFileChange(e, 'companyRegistration', setDocCompanyReg)}
                        className="sr-only"
                      />
                    </label>
                    <div id="companyRegistration-error">
                      <FieldValidationMessage
                        error={documentErrors.companyRegistration ? getText(documentErrors.companyRegistration) : ''}
                        valid={Boolean(docCompanyReg)}
                      />
                    </div>
                  </div>

                  {/* Doc 2: GST Registration */}
                  <div className={`p-4 rounded-xl border bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${documentErrors.gstCertificate ? 'border-red-500' : 'border-slate-200'}`}>
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        2. GST Registration Certificate (GSTIN) * (Mandatory)
                      </span>
                      <p className="text-[11px] text-slate-500">Government GST certificate copy showing Harohalli principal address.</p>
                      {docGST && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docGST.name} ({(docGST.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className={`cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border shrink-0 ${documentErrors.gstCertificate ? 'border-red-500' : 'border-slate-300'}`}>
                      <span>{getText(docGST ? 'replaceFile' : 'chooseFile')}</span>
                      <input
                        id="gstCertificate"
                        type="file"
                        required
                        accept=".pdf,.jpg,.jpeg,.png"
                        aria-invalid={Boolean(documentErrors.gstCertificate)}
                        aria-describedby="gstCertificate-error"
                        onChange={(e) => handleFileChange(e, 'gstCertificate', setDocGST)}
                        className="sr-only"
                      />
                    </label>
                    <div id="gstCertificate-error">
                      <FieldValidationMessage
                        error={documentErrors.gstCertificate ? getText(documentErrors.gstCertificate) : ''}
                        valid={Boolean(docGST)}
                      />
                    </div>
                  </div>

                  {/* Doc 3: Representative ID Proof */}
                  <div className={`p-4 rounded-xl border bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${documentErrors.representativeId ? 'border-red-500' : 'border-slate-200'}`}>
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        3. Authorised Representative ID Proof * (Mandatory)
                      </span>
                      <p className="text-[11px] text-slate-500">Aadhaar Card, Passport, or PAN card of director / authorized signatory.</p>
                      {docRepID && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docRepID.name} ({(docRepID.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className={`cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border shrink-0 ${documentErrors.representativeId ? 'border-red-500' : 'border-slate-300'}`}>
                      <span>{getText(docRepID ? 'replaceFile' : 'chooseFile')}</span>
                      <input
                        id="representativeId"
                        type="file"
                        required
                        accept=".pdf,.jpg,.jpeg,.png"
                        aria-invalid={Boolean(documentErrors.representativeId)}
                        aria-describedby="representativeId-error"
                        onChange={(e) => handleFileChange(e, 'representativeId', setDocRepID)}
                        className="sr-only"
                      />
                    </label>
                    <div id="representativeId-error">
                      <FieldValidationMessage
                        error={documentErrors.representativeId ? getText(documentErrors.representativeId) : ''}
                        valid={Boolean(docRepID)}
                      />
                    </div>
                  </div>

                  {/* Doc 4: Company Profile / Brochure */}
                  <div className={`p-4 rounded-xl border bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${documentErrors.companyProfile ? 'border-red-500' : 'border-slate-200'}`}>
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">
                        4. Company Profile / Capabilities Brochure * (Mandatory)
                      </span>
                      <p className="text-[11px] text-slate-500">Corporate deck or product catalogue for the HIA Members Directory.</p>
                      {docBrochure && (
                        <p className="text-xs font-bold text-royal-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {docBrochure.name} ({(docBrochure.size / 1024).toFixed(0)} KB)
                        </p>
                      )}
                    </div>
                    <label className={`cursor-pointer px-4 py-2 bg-white hover:bg-slate-100 text-navy-900 text-xs font-semibold rounded-lg border shrink-0 ${documentErrors.companyProfile ? 'border-red-500' : 'border-slate-300'}`}>
                      <span>{getText(docBrochure ? 'replaceFile' : 'chooseFile')}</span>
                      <input
                        id="companyProfile"
                        type="file"
                        required
                        accept=".pdf,.jpg,.jpeg,.png"
                        aria-invalid={Boolean(documentErrors.companyProfile)}
                        aria-describedby="companyProfile-error"
                        onChange={(e) => handleFileChange(e, 'companyProfile', setDocBrochure)}
                        className="sr-only"
                      />
                    </label>
                    <div id="companyProfile-error">
                      <FieldValidationMessage
                        error={documentErrors.companyProfile ? getText(documentErrors.companyProfile) : ''}
                        valid={Boolean(docBrochure)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* TERMS & CONDITIONS CHECKBOX */}
              <div className="pt-4 border-t border-slate-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="termsAccepted"
                    type="checkbox"
                    required
                    checked={termsAccepted}
                    aria-invalid={Boolean(termsError)}
                    aria-describedby={termsError ? 'termsAccepted-error' : undefined}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      if (e.target.checked) setTermsError('');
                    }}
                    className={`mt-1 h-4 w-4 rounded border-slate-300 text-royal-700 focus:ring-royal-700 ${termsError ? 'ring-2 ring-red-500' : ''}`}
                  />
                  <span className={`text-xs leading-relaxed ${termsError ? 'text-red-700' : 'text-slate-700'}`}>
                    I hereby certify that all information submitted is accurate and represents an active enterprise operating in KIADB Harohalli. *
                    I agree to abide by the bylaws, rules, and circulars of Harohalli Industrial Association (HIA).
                    I acknowledge that membership approval is subject to Secretariat scrutiny and verification of annual membership dues.
                  </span>
                </label>
                <div id="termsAccepted-error">
                  <FieldValidationMessage error={termsError} />
                </div>
              </div>

              {/* SUBMIT BUTTON */}
              <div>
                {submitting && (
                  <p className="mb-3 text-center text-xs text-royal-700">
                    Uploading private documents: {uploadProgress}%
                  </p>
                )}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
