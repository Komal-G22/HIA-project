'use client';

import React, { useRef, useState } from 'react';
import { X, Loader2, Upload, Trash2, CheckCircle2, AlertTriangle, ImagePlus } from 'lucide-react';
import { CompanyLogo, type CompanyProfile } from './CompanyProfileHeader';
import SafeImage from '../common/SafeImage';

const SECTORS = [
  'Manufacturing',
  'Engineering',
  'Automotive',
  'Food & Beverage',
  'Logistics',
  'IT & Digital',
  'Chemicals & Plastics',
  'Packaging',
  'Textiles & Garments',
  'Pharmaceuticals',
  'Electrical & Electronics',
  'Construction Materials',
];
const SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];

type FormState = {
  logo: string;
  name: string;
  sector: string;
  establishedYear: string;
  employeeCount: string;
  overview: string;
  description: string;
  productsServices: string;
  address: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  gallery: Array<{ url: string; caption: string }>;
};

function toForm(company: CompanyProfile): FormState {
  return {
    logo: company.logo || '',
    name: company.name || '',
    sector: company.sector === 'Not specified' ? '' : company.sector || '',
    establishedYear: company.establishedYear || '',
    employeeCount: company.employeeCount || '',
    overview: company.overview || '',
    description: company.description || '',
    productsServices: company.productsServices || '',
    address: company.address || '',
    website: company.website || '',
    contactEmail: company.contactEmail || '',
    contactPhone: company.contactPhone || '',
    gallery: company.gallery || [],
  };
}

function validate(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.name.trim().length < 2) errors.name = 'Enter the company name.';
  if (!form.sector.trim()) errors.sector = 'Choose or type your industry.';
  if (form.address.trim().length < 5) errors.address = 'Enter the company address.';
  if (form.establishedYear && !/^\d{4}$/.test(form.establishedYear.trim())) {
    errors.establishedYear = 'Use a 4-digit year, e.g. 2008.';
  } else if (form.establishedYear && Number(form.establishedYear) > new Date().getFullYear()) {
    errors.establishedYear = 'The year cannot be in the future.';
  }
  if (form.overview.length > 600) errors.overview = 'Keep this under 600 characters.';
  if (form.website.trim()) {
    try {
      const url = new URL(form.website.trim().match(/^https?:\/\//) ? form.website.trim() : `https://${form.website.trim()}`);
      if (!url.hostname.includes('.')) throw new Error();
    } catch {
      errors.website = 'Enter a valid website, e.g. www.company.com';
    }
  }
  if (form.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
    errors.contactEmail = 'Enter a valid email address.';
  }
  if (form.contactPhone.trim() && form.contactPhone.replace(/\D/g, '').length < 10) {
    errors.contactPhone = 'Enter a valid phone number with at least 10 digits.';
  }
  return errors;
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-slate-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      )}
    </label>
  );
}

export default function CompanyProfileEditor({
  company,
  onClose,
  onSaved,
}: {
  company: CompanyProfile;
  onClose: () => void;
  onSaved: (company: CompanyProfile) => void;
}) {
  const [form, setForm] = useState<FormState>(() => toForm(company));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'gallery' | null>(null);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: '' }));
  };

  const upload = async (file: File, kind: 'logo' | 'gallery'): Promise<string | null> => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setMessage({ type: 'error', text: `${file.name} must be JPG, PNG or WebP.` });
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: `${file.name} is larger than 5 MB.` });
      return null;
    }
    const data = new FormData();
    data.append('file', file);
    data.append('kind', kind);
    const res = await fetch(`/api/members/${company.id}/images`, { method: 'POST', body: data });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ type: 'error', text: json.error || 'Upload failed.' });
      return null;
    }
    return json.url as string;
  };

  const onLogoChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const previous = form.logo;
    const preview = URL.createObjectURL(file);
    set('logo', preview);
    setUploading('logo');
    setMessage(null);
    const url = await upload(file, 'logo');
    URL.revokeObjectURL(preview);
    set('logo', url || previous);
    setUploading(null);
  };

  const onGalleryChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;
    const room = 12 - form.gallery.length;
    if (room <= 0) {
      setMessage({ type: 'error', text: 'You can add up to 12 photos.' });
      return;
    }
    const selectedFiles = files.slice(0, room);
    const previews = selectedFiles.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setForm((current) => ({ ...current, gallery: [...current.gallery, ...previews.map(({ url }) => ({ url, caption: '' }))] }));
    setUploading('gallery');
    setMessage(null);
    for (const { file, url: previewUrl } of previews) {
      const url = await upload(file, 'gallery');
      URL.revokeObjectURL(previewUrl);
      setForm((current) => ({
        ...current,
        gallery: url
          ? current.gallery.map((item) => item.url === previewUrl ? { ...item, url } : item)
          : current.gallery.filter((item) => item.url !== previewUrl),
      }));
    }
    setUploading(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setMessage({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    const website = form.website.trim();
    try {
      const res = await fetch(`/api/members/${company.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logo: form.logo,
          name: form.name.trim(),
          sector: form.sector.trim(),
          establishedYear: form.establishedYear.trim(),
          employeeCount: form.employeeCount,
          overview: form.overview.trim(),
          description: form.description.trim(),
          productsServices: form.productsServices.trim(),
          address: form.address.trim(),
          website: website && !/^https?:\/\//.test(website) ? `https://${website}` : website,
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim(),
          gallery: form.gallery.map((item) => ({ url: item.url, caption: item.caption.trim() })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save your changes.');
      setMessage({ type: 'ok', text: 'Profile saved.' });
      onSaved({ ...company, ...data.company });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const input = (key: keyof FormState) =>
    `w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-700 ${
      errors[key] ? 'border-red-500' : 'border-slate-300'
    }`;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-navy-900/50" onClick={onClose}>
      <form
        onSubmit={save}
        onClick={(event) => event.stopPropagation()}
        className="flex h-[100dvh] w-full max-w-2xl flex-col bg-slate-50 shadow-2xl"
        aria-label="Edit company profile"
        noValidate
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Edit company profile</h2>
            <p className="text-xs text-slate-500">Changes appear on your public profile as soon as you save.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 sm:px-6 py-5">
          {/* Identity */}
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <legend className="px-1 text-sm font-bold text-navy-900">Company identity</legend>
            <div className="flex items-center gap-4">
              {form.logo && failedLogoUrl !== form.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo} alt={`${form.name || company.name} logo preview`} className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1" onError={() => setFailedLogoUrl(form.logo)} />
              ) : <CompanyLogo company={{ logo: null, name: form.name || company.name }} />}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => logoInput.current?.click()}
                  disabled={uploading !== null}
                  className="inline-flex items-center gap-2 rounded-lg border border-royal-700 px-3 py-2 text-xs font-bold text-royal-700 hover:bg-royal-50 disabled:opacity-50"
                >
                  {uploading === 'logo' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {form.logo ? 'Change logo' : 'Upload logo'}
                </button>
                {form.logo && (
                  <button
                    type="button"
                    onClick={() => set('logo', '')}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                )}
                <label className="w-full text-xs text-slate-500">Or enter an image URL<input type="url" value={form.logo.startsWith('blob:') ? '' : form.logo} onChange={(event) => set('logo', event.target.value)} placeholder="https://…" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800" /></label>
                <p className="w-full text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB. A square image works best.</p>
              </div>
              <input ref={logoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onLogoChosen} />
            </div>
            <Field label="Company name" required error={errors.name}>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={200} className={input('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Industry / category" required error={errors.sector}>
                <input
                  value={form.sector}
                  onChange={(e) => set('sector', e.target.value)}
                  list="hia-sectors"
                  maxLength={120}
                  placeholder="e.g. Packaging"
                  className={input('sector')}
                />
                <datalist id="hia-sectors">
                  {SECTORS.map((sector) => (
                    <option key={sector} value={sector} />
                  ))}
                </datalist>
              </Field>
              <Field label="Year established" error={errors.establishedYear}>
                <input
                  value={form.establishedYear}
                  onChange={(e) => set('establishedYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  placeholder="e.g. 2008"
                  className={input('establishedYear')}
                />
              </Field>
              <Field label="Company size">
                <select
                  value={form.employeeCount}
                  onChange={(e) => set('employeeCount', e.target.value)}
                  className={input('employeeCount')}
                >
                  <option value="">Not specified</option>
                  {[...new Set([...SIZES, form.employeeCount].filter(Boolean))].map((size) => (
                    <option key={size} value={size}>
                      {size} employees
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </fieldset>

          {/* About */}
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <legend className="px-1 text-sm font-bold text-navy-900">About the company</legend>
            <Field
              label="Company overview"
              hint={`A one- or two-line introduction shown at the top of your profile. ${form.overview.length}/600`}
              error={errors.overview}
            >
              <textarea
                value={form.overview}
                onChange={(e) => set('overview', e.target.value)}
                rows={3}
                maxLength={600}
                className={input('overview')}
              />
            </Field>
            <Field label="Company description" hint="History, capabilities, certifications, key customers.">
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={7}
                maxLength={5000}
                className={input('description')}
              />
            </Field>
            <Field
              label="Products and services"
              hint="Separate items with commas or new lines; each one is shown as a tag."
            >
              <textarea
                value={form.productsServices}
                onChange={(e) => set('productsServices', e.target.value)}
                rows={4}
                maxLength={3000}
                placeholder="e.g. Corrugated boxes, Printed cartons, Custom packaging"
                className={input('productsServices')}
              />
            </Field>
          </fieldset>

          {/* Contact */}
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <legend className="px-1 text-sm font-bold text-navy-900">Location and contact</legend>
            <Field label="Address" required error={errors.address}>
              <textarea
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                rows={2}
                maxLength={1000}
                className={input('address')}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Website" error={errors.website}>
                <input
                  value={form.website}
                  onChange={(e) => set('website', e.target.value)}
                  placeholder="www.company.com"
                  className={input('website')}
                />
              </Field>
              <Field label="Contact email" error={errors.contactEmail}>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => set('contactEmail', e.target.value)}
                  className={input('contactEmail')}
                />
              </Field>
              <Field label="Contact phone" error={errors.contactPhone} hint="Mobile, or landline with STD code (e.g. 080 2782 5000)">
                <input
                  value={form.contactPhone}
                  onChange={(e) => set('contactPhone', e.target.value)}
                  inputMode="tel"
                  className={input('contactPhone')}
                />
              </Field>
            </div>
          </fieldset>

          {/* Gallery */}
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <legend className="px-1 text-sm font-bold text-navy-900">Company photos ({form.gallery.length}/12)</legend>
            {form.gallery.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {form.gallery.map((image, index) => (
                  <li key={image.url} className="rounded-xl border border-slate-200 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <SafeImage src={image.url} alt={image.caption || 'Company photo preview'} className="aspect-[4/3] w-full rounded-lg object-cover" />
                    <input
                      value={image.caption}
                      onChange={(e) =>
                        set(
                          'gallery',
                          form.gallery.map((item, i) => (i === index ? { ...item, caption: e.target.value } : item))
                        )
                      }
                      maxLength={160}
                      placeholder="Caption (optional)"
                      className="mt-2 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                    <input
                      type="url"
                      value={image.url}
                      onChange={(e) => set('gallery', form.gallery.map((item, i) => i === index ? { ...item, url: e.target.value } : item))}
                      placeholder="Image URL"
                      className="mt-2 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => set('gallery', form.gallery.filter((_, i) => i !== index))}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              disabled={uploading !== null || form.gallery.length >= 12}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-5 text-sm font-semibold text-slate-600 hover:border-royal-400 hover:text-royal-700 disabled:opacity-50"
            >
              {uploading === 'gallery' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              Add photos
            </button>
            <input
              ref={galleryInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={onGalleryChosen}
            />
          </fieldset>

          <p className="text-xs text-slate-500">
            Membership number, membership status and directory visibility are managed by the HIA Secretariat.
          </p>
        </div>

        <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 sm:px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-5 text-sm" role="status">
            {message && (
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  message.type === 'ok' ? 'text-green-700' : 'text-red-600'
                }`}
              >
                {message.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                {message.text}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {message?.type === 'ok' ? 'Close' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || uploading !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-royal-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
