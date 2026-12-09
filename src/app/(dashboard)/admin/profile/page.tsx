'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/frontend/components/common/Avatar';
import { CheckCircle2, Trash2, Upload } from 'lucide-react';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';

export default function AdminProfilePage() {
  const { errors: fieldErrors, validFields, validate, validateAll } = useFieldValidation();
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preview, setPreview] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState('');
  const previewUrl = useRef<string | null>(null);

  const load = async () => {
    const res = await fetch('/api/profile');
    const data = await res.json();
    if (data.profile) {
      setProfile(data.profile);
      setName(data.profile.name || '');
      setPhone(data.profile.phone || '');
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    };
  }, []);

  const selectImage = (file: File | undefined) => {
    if (!file) return;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = URL.createObjectURL(file);
    setPreview(previewUrl.current);
    setSelectedFile(file);
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      !validateAll({
        name: { value: name, rule: 'name' },
        phone: { value: phone, rule: 'mobileOptional' },
      })
    ) return;
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone: phone || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      setProfile((current: any) => ({ ...current, ...data.profile }));
      setMessage('Profile updated successfully.');
    } catch (error: any) {
      setMessage(error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async () => {
    if (!selectedFile) return;
    setSaving(true);
    setUploadProgress(10);
    setMessage('');
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      const res = await fetch('/api/profile', { method: 'POST', body: form });
      setUploadProgress(80);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload profile picture');
      setUploadProgress(100);
      setProfile((current: any) => ({
        ...current,
        profileImageUrl: data.profileImageUrl,
      }));
      setPreview('');
      setSelectedFile(null);
      setMessage('Profile picture updated successfully.');
    } catch (error: any) {
      setMessage(error.message || 'Failed to upload profile picture.');
    } finally {
      setSaving(false);
      setTimeout(() => setUploadProgress(0), 500);
    }
  };

  const removeAvatar = async () => {
    if (!confirm('Remove your profile picture?')) return;
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/profile', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove profile picture');
      setProfile((current: any) => ({ ...current, profileImageUrl: null }));
      setPreview('');
      setSelectedFile(null);
      setMessage('Profile picture removed.');
    } catch (error: any) {
      setMessage(error.message || 'Failed to remove profile picture.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900">Administrator Profile</h1>
        <p className="text-xs text-slate-500 mt-1">Manage your personal information and profile picture.</p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-navy-900 mb-5">Profile Picture</h2>
          <div className="flex flex-col items-center">
            <Avatar
              src={preview || profile?.profileImageUrl}
              name={name || profile?.name}
              size="lg"
              className="border-royal-700"
            />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => selectImage(event.target.files?.[0])}
              className="mt-5 w-full text-xs"
              disabled={saving}
            />
            {uploadProgress > 0 && (
              <div className="w-full h-2 bg-slate-100 rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-royal-700 transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <button type="button" disabled={!selectedFile || saving} onClick={uploadAvatar} className="px-4 py-2 bg-navy-900 text-white text-xs font-bold rounded-lg disabled:opacity-50 flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Save Picture
              </button>
              <button type="button" disabled={!profile?.profileImageUrl || saving} onClick={removeAvatar} className="px-3 py-2 border border-red-200 text-red-600 text-xs font-bold rounded-lg disabled:opacity-50">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-navy-900 mb-5">Personal Information</h2>
          <form onSubmit={saveProfile} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <input value={name} onChange={(event) => { setName(event.target.value); validate('name', event.target.value, 'name'); }} onBlur={() => validate('name', name, 'name')} required minLength={2} maxLength={120} aria-invalid={Boolean(fieldErrors.name)} className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.name ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.name} valid={validFields.name} />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Address</label>
              <input value={profile?.email || ''} disabled className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <input type="tel" inputMode="numeric" value={phone} onChange={(event) => { setPhone(event.target.value); validate('phone', event.target.value, 'mobileOptional'); }} onBlur={() => validate('phone', phone, 'mobileOptional')} maxLength={16} aria-invalid={Boolean(fieldErrors.phone)} className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.phone ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.phone} valid={validFields.phone} />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="px-5 py-2 bg-navy-900 text-white font-bold rounded-xl disabled:opacity-50">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
