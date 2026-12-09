'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Upload,
  Trash2,
} from 'lucide-react';
import { Avatar } from '@/frontend/components/common/Avatar';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';

export default function MemberProfilePage() {
  const { errors: fieldErrors, validFields, validate, validateAll } = useFieldValidation();
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Edit fields
  const [name, setName] = useState('');
  const [sector, setSector] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [productsServices, setProductsServices] = useState('');
  const [description, setDescription] = useState('');
  const [profileUser, setProfileUser] = useState<any>(null);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarProgress, setAvatarProgress] = useState(0);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const profileRes = await fetch('/api/profile');
      const profileData = await profileRes.json();
      if (profileData.profile) {
        setProfileUser(profileData.profile);
        setProfileName(profileData.profile.name || '');
        setProfilePhone(profileData.profile.phone || '');
      }
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();
      if (authData.user?.companyId) {
        const res = await fetch(`/api/members/${authData.user.companyId}`);
        const data = await res.json();
        if (data.company) {
          setCompany(data.company);
          setName(data.company.name || '');
          setSector(data.company.sector || '');
          setAddress(data.company.address || '');
          setWebsite(data.company.website || '');
          setContactEmail(data.company.contactEmail || '');
          setContactPhone(data.company.contactPhone || '');
          setProductsServices(data.company.productsServices || '');
          setDescription(data.company.description || '');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    if (
      !validateAll({
        companyName: { value: name, rule: 'name' },
        sector: { value: sector, rule: 'required' },
        address: { value: address, rule: 'required' },
        contactEmail: { value: contactEmail, rule: 'email' },
        contactPhone: { value: contactPhone, rule: 'contactPhone' },
      })
    ) return;
    setSaving(true);
    setSaveSuccess(false);

    try {
      const res = await fetch(`/api/members/${company.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          sector,
          address,
          website,
          contactEmail,
          contactPhone,
          productsServices,
          description,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        alert(data.error || 'Failed to update profile');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setSaving(false);
    }
  };

  const selectAvatar = (file: File | undefined) => {
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarFile(file);
  };

  const savePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !validateAll({
        profileName: { value: profileName, rule: 'name' },
        profilePhone: { value: profilePhone, rule: 'mobileOptional' },
      })
    ) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profileName, phone: profilePhone || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      setProfileUser((current: any) => ({ ...current, ...data.profile }));
      setSaveSuccess(true);
    } catch (error: any) {
      alert(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return;
    setSaving(true);
    setAvatarProgress(10);
    try {
      const form = new FormData();
      form.append('file', avatarFile);
      const res = await fetch('/api/profile', { method: 'POST', body: form });
      setAvatarProgress(80);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload profile picture');
      setAvatarProgress(100);
      setProfileUser((current: any) => ({
        ...current,
        profileImageUrl: data.profileImageUrl,
      }));
      setAvatarPreview('');
      setAvatarFile(null);
      setSaveSuccess(true);
    } catch (error: any) {
      alert(error.message || 'Failed to upload profile picture');
    } finally {
      setSaving(false);
      setTimeout(() => setAvatarProgress(0), 500);
    }
  };

  const removeAvatar = async () => {
    if (!confirm('Remove your profile picture?')) return;
    setSaving(true);
    try {
      const res = await fetch('/api/profile', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove profile picture');
      setProfileUser((current: any) => ({ ...current, profileImageUrl: null }));
      setAvatarPreview('');
      setAvatarFile(null);
      setSaveSuccess(true);
    } catch (error: any) {
      alert(error.message || 'Failed to remove profile picture');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs font-semibold text-slate-600">Loading company profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Company Profile & Public Listing
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your company details displayed on the public HIA Members Directory.
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-royal-800 bg-royal-50 px-3 py-1.5 rounded-lg border border-royal-200 shrink-0">
          Membership No: {company?.membershipNo || 'HIA-2026-MEMBER'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-navy-900 mb-5">Personal Profile Picture</h2>
          <div className="flex flex-col items-center">
            <Avatar
              src={avatarPreview || profileUser?.profileImageUrl}
              name={profileName || profileUser?.name}
              size="lg"
              className="border-royal-700"
            />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => selectAvatar(event.target.files?.[0])}
              className="mt-5 w-full text-xs"
              disabled={saving}
            />
            {avatarProgress > 0 && (
              <div className="w-full h-2 bg-slate-100 rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-royal-700 transition-all" style={{ width: `${avatarProgress}%` }} />
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <button type="button" disabled={!avatarFile || saving} onClick={uploadAvatar} className="px-4 py-2 bg-navy-900 text-white text-xs font-bold rounded-lg disabled:opacity-50 flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Save Picture
              </button>
              <button type="button" disabled={!profileUser?.profileImageUrl || saving} onClick={removeAvatar} className="px-3 py-2 border border-red-200 text-red-600 text-xs font-bold rounded-lg disabled:opacity-50">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-navy-900 mb-5">Personal Information</h2>
          <form onSubmit={savePersonalProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <input value={profileName} onChange={(event) => { setProfileName(event.target.value); validate('profileName', event.target.value, 'name'); }} onBlur={() => validate('profileName', profileName, 'name')} required minLength={2} maxLength={120} aria-invalid={Boolean(fieldErrors.profileName)} className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.profileName ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.profileName} valid={validFields.profileName} />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <input type="tel" inputMode="numeric" value={profilePhone} onChange={(event) => { setProfilePhone(event.target.value); validate('profilePhone', event.target.value, 'mobileOptional'); }} onBlur={() => validate('profilePhone', profilePhone, 'mobileOptional')} maxLength={16} aria-invalid={Boolean(fieldErrors.profilePhone)} className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.profilePhone ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.profilePhone} valid={validFields.profilePhone} />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input value={profileUser?.email || ''} disabled className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" disabled={saving} className="px-5 py-2 bg-navy-900 text-white font-bold rounded-xl disabled:opacity-50">Save Personal Details</button>
            </div>
          </form>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        {saveSuccess && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Company profile updated successfully! Changes are immediately live in the Members Directory.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Company / Enterprise Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={200}
                value={name}
                onChange={(e) => { setName(e.target.value); validate('companyName', e.target.value, 'name'); }}
                onBlur={() => validate('companyName', name, 'name')}
                aria-invalid={Boolean(fieldErrors.companyName)}
                className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.companyName ? 'border-red-500' : 'border-slate-300'}`}
              />
              <FieldValidationMessage error={fieldErrors.companyName} valid={validFields.companyName} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Industry Sector *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={sector}
                onChange={(e) => { setSector(e.target.value); validate('sector', e.target.value, 'required'); }}
                onBlur={() => validate('sector', sector, 'required')}
                aria-invalid={Boolean(fieldErrors.sector)}
                className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.sector ? 'border-red-500' : 'border-slate-300'}`}
              />
              <FieldValidationMessage error={fieldErrors.sector} valid={validFields.sector} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Factory Location in Harohalli *</label>
            <input
              type="text"
              required
              minLength={10}
              maxLength={1000}
              value={address}
              onChange={(e) => { setAddress(e.target.value); validate('address', e.target.value, 'required'); }}
              onBlur={() => validate('address', address, 'required')}
              aria-invalid={Boolean(fieldErrors.address)}
              className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.address ? 'border-red-500' : 'border-slate-300'}`}
            />
            <FieldValidationMessage error={fieldErrors.address} valid={validFields.address} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Public Contact Email *</label>
              <input
                type="email"
                required
                maxLength={254}
                autoCapitalize="none"
                spellCheck={false}
                value={contactEmail}
                onChange={(e) => { setContactEmail(e.target.value); validate('contactEmail', e.target.value, 'email'); }}
                onBlur={() => validate('contactEmail', contactEmail, 'email')}
                aria-invalid={Boolean(fieldErrors.contactEmail)}
                className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.contactEmail ? 'border-red-500' : 'border-slate-300'}`}
              />
              <FieldValidationMessage error={fieldErrors.contactEmail} valid={validFields.contactEmail} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Published Phone / Desk *</label>
              <input
                type="tel"
                required
                inputMode="numeric"
                maxLength={20}
                value={contactPhone}
                onChange={(e) => { setContactPhone(e.target.value); validate('contactPhone', e.target.value, 'contactPhone'); }}
                onBlur={() => validate('contactPhone', contactPhone, 'contactPhone')}
                aria-invalid={Boolean(fieldErrors.contactPhone)}
                className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.contactPhone ? 'border-red-500' : 'border-slate-300'}`}
              />
              <FieldValidationMessage error={fieldErrors.contactPhone} valid={validFields.contactPhone} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Corporate Website (Optional)</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Products & Services *</label>
            <textarea
              required
              rows={3}
              value={productsServices}
              onChange={(e) => setProductsServices(e.target.value)}
              placeholder="Key products, CNC capabilities, toolroom equipment, and assemblies..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Company Overview / Introduction</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
            ></textarea>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
              <Save className="w-4 h-4 text-lime" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
