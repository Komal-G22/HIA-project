'use client';

import React, { useEffect, useMemo, useState } from 'react';
import ProfilePhoto from '@/frontend/components/common/ProfilePhoto';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { LEADERSHIP_CATEGORIES, LEADERSHIP_CATEGORY_IDS, type LeadershipCategoryId } from '@/lib/cms/leadership';

type LocalizedText = { en: string; kn: string };
type Member = {
  id: string;
  name: string;
  designation: string;
  biography: LocalizedText;
  professionalBackground: LocalizedText;
  education: LocalizedText;
  achievements: LocalizedText;
  photoUrl: string;
  sortOrder: number;
  isPublished: boolean;
};
type Category = { description: LocalizedText; members: Member[] };
type CategoryMap = Record<LeadershipCategoryId, Category>;
type MemberForm = Omit<Member, 'id'> & { id?: string };

function emptyCategories(): CategoryMap {
  return Object.fromEntries(LEADERSHIP_CATEGORY_IDS.map((id) => [id, {
    description: { en: '', kn: '' },
    members: [],
  }])) as CategoryMap;
}

export default function LeadershipCategoriesAdminPage() {
  const [selected, setSelected] = useState<LeadershipCategoryId>('key_people');
  const [categories, setCategories] = useState<CategoryMap>(emptyCategories);
  const [loading, setLoading] = useState(true);
  const [savingDescription, setSavingDescription] = useState(false);
  const [editing, setEditing] = useState<MemberForm | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const category = categories[selected];
  const orderedMembers = useMemo(
    () => [...category.members].sort((a, b) => a.sortOrder - b.sortOrder),
    [category.members]
  );

  useEffect(() => {
    let active = true;
    fetch('/api/leadership?all=true', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load leadership records.');
        if (active) setCategories({ ...emptyCategories(), ...(result.data?.categories || {}) });
      })
      .catch((loadError) => { if (active) setError(loadError.message || 'Could not load leadership records.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const apiRequest = async (method: 'POST' | 'PATCH' | 'DELETE', body: Record<string, unknown>) => {
    const response = await fetch('/api/leadership', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Leadership changes could not be saved.');
    return result;
  };

  const saveDescription = async () => {
    setError('');
    setNotice('');
    setSavingDescription(true);
    try {
      await apiRequest('PATCH', { action: 'category.update', category: selected, description: category.description });
      setNotice('Category description saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Category description could not be saved.');
    } finally {
      setSavingDescription(false);
    }
  };

  const startNewMember = () => {
    setError('');
    setNotice('');
    setPhotoPreview('');
    setEditing({
      name: '', designation: '', biography: { en: '', kn: '' },
      professionalBackground: { en: '', kn: '' }, education: { en: '', kn: '' }, achievements: { en: '', kn: '' },
      photoUrl: '',
      sortOrder: orderedMembers.length, isPublished: false,
    });
  };

  const editMember = (member: Member) => {
    setError('');
    setNotice('');
    setPhotoPreview(member.photoUrl);
    setEditing({
      ...member,
      biography: { ...member.biography },
      professionalBackground: { ...member.professionalBackground },
      education: { ...member.education },
      achievements: { ...member.achievements },
    });
  };

  const setFormValue = <K extends keyof MemberForm>(key: K, value: MemberForm[K]) => {
    setEditing((current) => current ? { ...current, [key]: value } : current);
  };

  const uploadPhoto = (file?: File) => {
    if (!file || !editing) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Select a JPG, JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Images must be 5 MB or smaller.');
      return;
    }

    setError('');
    setNotice('');
    if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
    const localPreview = URL.createObjectURL(file);
    setPhotoPreview(localPreview);
    setUploadProgress(0);
    const form = new FormData();
    form.append('file', file);
    form.append('key', `leadership-${selected}`);
    form.append('altText', editing.name || LEADERSHIP_CATEGORIES[selected]);
    const request = new XMLHttpRequest();
    request.open('POST', '/api/media');
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round(event.loaded / event.total * 100));
    };
    request.onload = () => {
      let result: any = {};
      try { result = JSON.parse(request.responseText); } catch { /* handled below */ }
      setUploadProgress(null);
      if (request.status < 200 || request.status >= 300 || !result.asset?.url) {
        setError(result.error || 'Photograph upload failed.');
        return;
      }
      setFormValue('photoUrl', result.asset.url);
      setPhotoPreview(result.asset.url);
      setNotice('Photograph uploaded. Save the member record to finish.');
    };
    request.onerror = () => {
      setUploadProgress(null);
      setError('Photograph upload failed. Check the connection and try again.');
    };
    request.send(form);
  };

  const saveMember = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    if (uploadProgress !== null) {
      setError('Wait for the photograph upload to finish.');
      return;
    }
    setError('');
    setNotice('');
    try {
      if (editing.id) {
        const result = await apiRequest('PATCH', {
          action: 'member.update', category: selected, id: editing.id, member: editing,
        });
        setCategories((current) => ({
          ...current,
          [selected]: {
            ...current[selected],
            members: current[selected].members.map((member) => member.id === editing.id ? result.result : member),
          },
        }));
      } else {
        const result = await apiRequest('POST', { action: 'member.create', category: selected, member: editing });
        setCategories((current) => ({
          ...current,
          [selected]: { ...current[selected], members: [...current[selected].members, result.result] },
        }));
      }
      setEditing(null);
      setPhotoPreview('');
      setNotice('Member details saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Member details could not be saved.');
    }
  };

  const togglePublished = async (member: Member) => {
    setError('');
    setNotice('');
    try {
      const result = await apiRequest('PATCH', {
        action: 'member.update', category: selected, id: member.id,
        member: { ...member, isPublished: !member.isPublished },
      });
      setCategories((current) => ({
        ...current,
        [selected]: {
          ...current[selected],
          members: current[selected].members.map((item) => item.id === member.id ? result.result : item),
        },
      }));
      setNotice(member.isPublished ? 'Member unpublished.' : 'Member published.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Publish status could not be changed.');
    }
  };

  const deleteMember = async (member: Member) => {
    if (!window.confirm(`Delete ${member.name} from ${LEADERSHIP_CATEGORIES[selected]}? This change is recorded in CMS history.`)) return;
    setError('');
    setNotice('');
    try {
      await apiRequest('DELETE', { action: 'member.delete', category: selected, id: member.id });
      setCategories((current) => ({
        ...current,
        [selected]: { ...current[selected], members: current[selected].members.filter((item) => item.id !== member.id) },
      }));
      setNotice('Member removed.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Member could not be deleted.');
    }
  };

  const moveMember = async (member: Member, offset: -1 | 1) => {
    const index = orderedMembers.findIndex((item) => item.id === member.id);
    const targetIndex = index + offset;
    if (index < 0 || targetIndex < 0 || targetIndex >= orderedMembers.length) return;
    const reordered = [...orderedMembers];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setError('');
    try {
      await apiRequest('PATCH', { action: 'member.reorder', category: selected, memberIds: reordered.map((item) => item.id) });
      setCategories((current) => ({ ...current, [selected]: { ...current[selected], members: reordered.map((item, sortOrder) => ({ ...item, sortOrder })) } }));
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : 'Member order could not be changed.');
    }
  };

  if (loading) {
    return <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" />Loading leadership records…</div>;
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-royal-800">Who We Are</p>
        <h1 className="mt-1 text-2xl font-black text-navy-900">Leadership Categories</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">Manage the four leadership categories shown on the public About page. Each member can be published independently. Changes are saved to the existing, revisioned website content store.</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <label htmlFor="leadership-category" className="mb-2 block text-sm font-bold text-slate-800">Category</label>
        <select id="leadership-category" value={selected} disabled={Boolean(editing)} onChange={(event) => { setSelected(event.target.value as LeadershipCategoryId); setEditing(null); setPhotoPreview(''); setError(''); setNotice(''); }} className="w-full max-w-xl rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-navy-900 disabled:opacity-50">
          {LEADERSHIP_CATEGORY_IDS.map((id) => <option value={id} key={id}>{LEADERSHIP_CATEGORIES[id]}</option>)}
        </select>

        <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">Category description (English)
            <textarea rows={3} maxLength={4000} value={category.description.en} onChange={(event) => setCategories((current) => ({ ...current, [selected]: { ...current[selected], description: { ...current[selected].description, en: event.target.value } } }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" />
          </label>
          <label className="text-xs font-bold text-slate-700">ವಿಭಾಗದ ವಿವರಣೆ (ಕನ್ನಡ)
            <textarea rows={3} maxLength={4000} value={category.description.kn} onChange={(event) => setCategories((current) => ({ ...current, [selected]: { ...current[selected], description: { ...current[selected].description, kn: event.target.value } } }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" />
          </label>
          <div className="md:col-span-2">
            <button type="button" onClick={saveDescription} disabled={savingDescription} className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
              {savingDescription ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save category description
            </button>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-lg font-black text-navy-900">{LEADERSHIP_CATEGORIES[selected]}</h2>
            <p className="text-xs text-slate-500">{orderedMembers.length} member{orderedMembers.length === 1 ? '' : 's'} · display order follows the list below</p>
          </div>
          <button type="button" onClick={startNewMember} className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-4 py-2 text-xs font-bold text-white hover:bg-royal-800">
            <Plus className="h-4 w-4" /> Add member
          </button>
        </div>

        {orderedMembers.length === 0 && !editing && <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No members in this category yet. Add a member when the details are ready.</div>}

        <div className="mt-4 space-y-3">
          {orderedMembers.map((member, index) => (
            <article key={member.id} className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center">
              <ProfilePhoto src={member.photoUrl} name={member.name} size="preview" />
              <div className="min-w-0">
                <h3 className="break-words font-bold text-navy-900">{member.name}</h3>
                <p className="text-sm text-royal-800">{member.designation}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{member.biography.en || member.biography.kn || 'No biography provided.'}</p>
                <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${member.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{member.isPublished ? 'Published' : 'Unpublished'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button type="button" onClick={() => moveMember(member, -1)} disabled={index === 0} aria-label={`Move ${member.name} up`} className="rounded-lg border border-slate-300 p-2 disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => moveMember(member, 1)} disabled={index === orderedMembers.length - 1} aria-label={`Move ${member.name} down`} className="rounded-lg border border-slate-300 p-2 disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" onClick={() => togglePublished(member)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">{member.isPublished ? 'Unpublish' : 'Publish'}</button>
                <button type="button" onClick={() => editMember(member)} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-navy-900 hover:bg-slate-200">Edit</button>
                <button type="button" onClick={() => deleteMember(member)} aria-label={`Delete ${member.name}`} className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </article>
          ))}
        </div>

        {editing && (
          <form onSubmit={saveMember} className="mt-6 rounded-2xl border border-royal-200 bg-royal-50/50 p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-black text-navy-900">{editing.id ? 'Edit member' : 'Add member'}</h2>
              <button type="button" onClick={() => { setEditing(null); setPhotoPreview(''); setUploadProgress(null); }} aria-label="Close member editor" className="rounded-lg p-2 text-slate-600 hover:bg-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-5 lg:grid-cols-[12rem_minmax(0,1fr)]">
              <div>
                <ProfilePhoto src={photoPreview || editing.photoUrl} name={editing.name || 'Member photograph preview'} size="card" />
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-royal-700 bg-white px-3 py-2 text-xs font-bold text-royal-800 hover:bg-royal-50">
                  <ImagePlus className="h-4 w-4" /> {editing.photoUrl ? 'Replace photograph' : 'Upload photograph'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploadProgress !== null} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; uploadPhoto(file); }} />
                </label>
                {editing.photoUrl && <button type="button" onClick={() => { setFormValue('photoUrl', ''); setPhotoPreview(''); }} className="mt-2 w-full text-xs font-semibold text-red-700 hover:underline">Remove photograph</button>}
                {uploadProgress !== null && <div className="mt-2" role="status"><div className="h-2 overflow-hidden rounded bg-slate-200"><div className="h-full bg-royal-700 transition-all" style={{ width: `${uploadProgress}%` }} /></div><p className="mt-1 text-center text-xs text-slate-600">Uploading {uploadProgress}%</p></div>}
                <p className="mt-2 text-[10px] text-slate-500">JPG, JPEG, PNG or WebP · max 5 MB</p>
              </div>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-700">Name<input required minLength={2} maxLength={120} value={editing.name} onChange={(event) => setFormValue('name', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Designation<input required minLength={2} maxLength={120} value={editing.designation} onChange={(event) => setFormValue('designation', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Biography (English)<textarea maxLength={2000} rows={4} value={editing.biography.en} onChange={(event) => setFormValue('biography', { ...editing.biography, en: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">ಜೀವನಚರಿತ್ರೆ (ಕನ್ನಡ)<textarea maxLength={2000} rows={4} value={editing.biography.kn} onChange={(event) => setFormValue('biography', { ...editing.biography, kn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Professional background (English)<textarea maxLength={4000} rows={4} value={editing.professionalBackground.en} onChange={(event) => setFormValue('professionalBackground', { ...editing.professionalBackground, en: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Professional background (Kannada)<textarea maxLength={4000} rows={4} value={editing.professionalBackground.kn} onChange={(event) => setFormValue('professionalBackground', { ...editing.professionalBackground, kn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Education & qualifications (English)<textarea maxLength={4000} rows={3} value={editing.education.en} onChange={(event) => setFormValue('education', { ...editing.education, en: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Education & qualifications (Kannada)<textarea maxLength={4000} rows={3} value={editing.education.kn} onChange={(event) => setFormValue('education', { ...editing.education, kn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Achievements (English)<textarea maxLength={4000} rows={3} value={editing.achievements.en} onChange={(event) => setFormValue('achievements', { ...editing.achievements, en: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-bold text-slate-700">Achievements (Kannada)<textarea maxLength={4000} rows={3} value={editing.achievements.kn} onChange={(event) => setFormValue('achievements', { ...editing.achievements, kn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2"><input type="checkbox" checked={editing.isPublished} onChange={(event) => setFormValue('isPublished', event.target.checked)} className="h-4 w-4 rounded border-slate-300" /> Publish this member on the public About page</label>
                <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
                  <button type="button" onClick={() => { setEditing(null); setPhotoPreview(''); }} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
                  <button type="submit" disabled={uploadProgress !== null} className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" /> Save member</button>
                </div>
              </div>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
