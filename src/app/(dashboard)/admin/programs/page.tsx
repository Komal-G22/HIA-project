'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, ImagePlus, Loader2, Plus, Save } from 'lucide-react';
import SafeImage from '@/frontend/components/common/SafeImage';

type Program = {
  id: string;
  title: string;
  category: string;
  description: string;
  schedule: string;
  location: string;
  fee: string;
  targetAudience: string;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  pastRecords: string | null;
  image: string | null;
  isPublished: boolean;
};

type ProgramForm = Omit<Program, 'id' | 'pastRecords'> & { id?: string; pastRecords: string };
const EMPTY_FORM: ProgramForm = {
  title: '', category: '', description: '', schedule: '', location: '', fee: '',
  targetAudience: '', status: 'UPCOMING', pastRecords: '', image: null, isPublished: false,
};

export default function AdminProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [form, setForm] = useState<ProgramForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/programs?admin=true', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load programs.');
      setPrograms(data.programs || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load programs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch(form.id ? `/api/programs/${encodeURIComponent(form.id)}` : '/api/programs', {
        method: form.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(form.id ? { cache: 'no-store' as RequestCache } : {}),
        body: JSON.stringify(form.id ? { id: form.id, ...form, isPublished: form.isPublished } : form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save program.');
      setNotice(form.isPublished ? 'Program saved and published.' : 'Program saved as a draft.');
      setForm(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save program.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (program: Program) => {
    setError(''); setNotice('');
    try {
      const response = await fetch(`/api/programs/${encodeURIComponent(program.id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: program.id, isPublished: !program.isPublished }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not change publication status.');
      setPrograms((current) => current.map((item) => item.id === program.id ? data.program : item));
      setNotice(data.program.isPublished ? 'Program published.' : 'Program moved to drafts.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change publication status.');
    }
  };

  const uploadImage = async (file?: File) => {
    if (!file || !form) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(file.size > 5 * 1024 * 1024 ? 'Image must be 5 MB or smaller.' : 'Choose a JPG, PNG or WebP image.');
      return;
    }
    setUploading(true); setError('');
    try {
      const body = new FormData(); body.append('file', file); body.append('key', 'programs'); body.append('altText', form.title || file.name);
      const response = await fetch('/api/media', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok || !data.asset?.url) throw new Error(data.error || 'Image upload failed.');
      setForm((current) => current ? { ...current, image: data.asset.url } : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const update = <K extends keyof ProgramForm>(key: K, value: ProgramForm[K]) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-navy-900">Programs</h1>
          <p className="mt-1 text-sm text-slate-600">Manage drafts and published programs. Lifecycle status is separate from publication.</p>
        </div>
        <button type="button" onClick={() => { setError(''); setForm({ ...EMPTY_FORM }); }} className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-4 py-2.5 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Add program</button>
      </header>
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

      {form && (
        <form onSubmit={save} className="mb-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-navy-900">{form.id ? 'Edit program' : 'New program'}</h2><button type="button" onClick={() => setForm(null)} className="text-sm font-semibold text-slate-600">Cancel</button></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Title<input required value={form.title} onChange={(event) => update('title', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Category<input required value={form.category} onChange={(event) => update('category', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold sm:col-span-2">Description<textarea required rows={3} value={form.description} onChange={(event) => update('description', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Lifecycle status<select value={form.status} onChange={(event) => update('status', event.target.value as ProgramForm['status'])} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"><option value="UPCOMING">Upcoming</option><option value="ONGOING">Ongoing</option><option value="COMPLETED">Completed</option></select></label>
            <label className="text-sm font-semibold">Schedule<input value={form.schedule} onChange={(event) => update('schedule', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Location<input value={form.location} onChange={(event) => update('location', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Fee<input value={form.fee} onChange={(event) => update('fee', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Target audience<input value={form.targetAudience} onChange={(event) => update('targetAudience', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold sm:col-span-2">Past records<textarea rows={2} value={form.pastRecords} onChange={(event) => update('pastRecords', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {form.image && <SafeImage src={form.image} alt={`${form.title || 'Program'} preview`} className="h-24 w-40 rounded-lg border border-slate-200 object-cover" />}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-royal-700 px-3 py-2 text-sm font-semibold text-royal-800"><ImagePlus className="h-4 w-4" />{uploading ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(event) => { void uploadImage(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} /></label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isPublished} onChange={(event) => update('isPublished', event.target.checked)} /> Publish on save</label>
            <button type="submit" disabled={saving || uploading} className="ml-auto inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save</button>
          </div>
          <section aria-label="Program preview" className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {form.image && <SafeImage src={form.image} alt={form.title || 'Program preview'} className="h-44 w-full object-cover" />}
            <div className="p-4"><div className="flex flex-wrap items-center gap-2 text-xs font-bold"><span className="rounded bg-navy-900 px-2 py-1 text-white">{form.category || 'Category'}</span><span className="rounded bg-slate-200 px-2 py-1 text-slate-700">{form.status}</span><span className={`rounded px-2 py-1 ${form.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{form.isPublished ? 'Published' : 'Draft preview'}</span></div><h3 className="mt-3 text-lg font-bold text-navy-900">{form.title || 'Program title'}</h3><p className="mt-1 text-sm text-slate-600">{form.description || 'Program description preview'}</p></div>
          </section>
        </form>
      )}

      {loading ? <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">Loading programs…</p> : programs.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500"><BookOpen className="mx-auto mb-2 h-8 w-8" />No programs yet.</div> : (
        <div className="grid gap-4 md:grid-cols-2">
          {programs.map((program) => <article key={program.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {program.image && <SafeImage src={program.image} alt={program.title} className="h-40 w-full object-cover" />}
            <div className="p-4"><div className="mb-2 flex items-center justify-between gap-2"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-bold">{program.status}</span><span className={`rounded px-2 py-1 text-xs font-bold ${program.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{program.isPublished ? 'Published' : 'Draft'}</span></div><h2 className="font-bold text-navy-900">{program.title}</h2><p className="mt-1 line-clamp-3 text-sm text-slate-600">{program.description}</p><div className="mt-4 flex gap-2"><button type="button" onClick={() => { setError(''); setForm({ ...program, pastRecords: program.pastRecords || '' }); }} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold">Preview / Edit</button><button type="button" onClick={() => void togglePublished(program)} className="rounded-lg bg-royal-700 px-3 py-2 text-xs font-bold text-white">{program.isPublished ? 'Unpublish' : 'Publish'}</button></div></div>
          </article>)}
        </div>
      )}
    </main>
  );
}
