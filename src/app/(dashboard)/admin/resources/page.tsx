'use client';

import { FormEvent, useEffect, useState } from 'react';
import { FileText, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';

interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  fileType: string;
  fileUrl: string;
  fileSize: string | null;
  isMemberOnly: boolean;
  publishDate: string;
}

const CATEGORIES = [
  'Industrial Policies',
  'Government Guidelines',
  'HIA Circulars',
  'Notices and Announcements',
  'Membership Application Forms',
  'Other Forms and Downloads',
  'Reports and Publications',
];

export default function AdminResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Resource | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    fileType: 'PDF',
    fileUrl: '',
    fileSize: '',
    isMemberOnly: false,
    publishDate: new Date().toISOString().slice(0, 10),
  });

  const loadResources = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/resources?admin=true');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to load resources.');
      setResources(data.resources || []);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to load resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadResources();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: CATEGORIES[0],
      fileType: 'PDF',
      fileUrl: '',
      fileSize: '',
      isMemberOnly: false,
      publishDate: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEdit = (resource: Resource) => {
    setEditing(resource);
    setForm({
      title: resource.title,
      description: resource.description || '',
      category: resource.category,
      fileType: resource.fileType,
      fileUrl: resource.fileUrl,
      fileSize: resource.fileSize || '',
      isMemberOnly: resource.isMemberOnly,
      publishDate: new Date(resource.publishDate).toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const response = await fetch(
        editing ? `/api/resources/${editing.id}` : '/api/resources',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            publishDate: new Date(form.publishDate).toISOString(),
            fileSize: form.fileSize || null,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save resource.');
      setFormOpen(false);
      setFeedback(editing ? 'Resource updated.' : 'Resource created.');
      await loadResources();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to save resource.');
    } finally {
      setSaving(false);
    }
  };

  const uploadResourceFile = async (file?: File) => {
    if (!file) return;
    setUploadingFile(true);
    setFeedback('');
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('key', 'resources');
      body.append('altText', form.title || file.name);
      const response = await fetch('/api/media', { method: 'POST', body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.asset?.url) throw new Error(data.error || 'Document upload failed.');
      const extension = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      const size = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      setForm((current) => ({ ...current, fileUrl: data.asset.url, fileType: extension, fileSize: size }));
      setFeedback('Document uploaded. Save the resource to publish it.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Document upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const remove = async (resource: Resource) => {
    if (!window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/resources/${resource.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete resource.');
      setFeedback('Resource deleted.');
      await loadResources();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to delete resource.');
    }
  };

  const visibleResources = resources.filter((resource) =>
    `${resource.title} ${resource.description} ${resource.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-navy-900">Website Resources</h1>
          <p className="mt-1 text-sm text-slate-500">Manage public and member-only downloads.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">
          <Plus className="h-4 w-4" /> Add Resource
        </button>
      </header>

      {feedback && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">{feedback}</p>}

      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <Search className="h-4 w-4 text-slate-400" />
        <input aria-label="Search resources" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search resources" className="w-full outline-none" />
      </div>

      {loading ? (
        <p className="py-12 text-center text-slate-500">Loading resources…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="p-4">Resource</th><th className="p-4">Category</th><th className="p-4">Access</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleResources.map((resource) => (
                <tr key={resource.id}>
                  <td className="p-4">
                    <div className="flex items-start gap-3">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-royal-700" />
                      <div><p className="font-bold text-navy-900">{resource.title}</p><p className="max-w-xl truncate text-xs text-slate-500">{resource.description}</p></div>
                    </div>
                  </td>
                  <td className="p-4">{resource.category}</td>
                  <td className="p-4">{resource.isMemberOnly ? 'Members' : 'Public'}</td>
                  <td className="space-x-2 p-4 text-right">
                    <button aria-label={`Edit ${resource.title}`} onClick={() => openEdit(resource)} className="rounded-lg p-2 text-royal-700 hover:bg-royal-50"><Pencil className="h-4 w-4" /></button>
                    <button aria-label={`Delete ${resource.title}`} onClick={() => void remove(resource)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {visibleResources.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-500">No resources found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-900/60 p-4">
          <form onSubmit={save} className="my-8 max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-black text-navy-900">{editing ? 'Edit Resource' : 'Add Resource'}</h2>
            <label className="block text-sm font-semibold">Title<input required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
            <label className="block text-sm font-semibold">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} className="mt-1 w-full rounded-lg border p-2" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-1 w-full rounded-lg border p-2">{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="block text-sm font-semibold">File type<input required maxLength={20} value={form.fileType} onChange={(event) => setForm({ ...form, fileType: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
            </div>
            <div>
              <label className="block text-sm font-semibold">Resource document</label>
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-royal-700 px-3 py-2 text-xs font-bold text-white">
                <Upload className="h-4 w-4" /> {uploadingFile ? 'Uploading…' : 'Choose from Device'}
                <input type="file" accept="application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={uploadingFile} className="sr-only" onChange={(event) => { void uploadResourceFile(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
              </label>
              <p className="mt-1 text-xs text-slate-500">PDF or Word document, up to 20 MB. A URL can also be entered below.</p>
              <label className="mt-3 block text-sm font-semibold">File URL<input required type="text" value={form.fileUrl} onChange={(event) => setForm({ ...form, fileUrl: event.target.value })} placeholder="https://… or /documents/…" className="mt-1 w-full rounded-lg border p-2" /></label>
            </div>
            {form.fileUrl && <a className="text-xs font-semibold text-royal-700 underline" href={form.fileUrl} target="_blank" rel="noreferrer">Preview / open selected file</a>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">File size<input value={form.fileSize} onChange={(event) => setForm({ ...form, fileSize: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
              <label className="block text-sm font-semibold">Publish date<input required type="date" value={form.publishDate} onChange={(event) => setForm({ ...form, publishDate: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isMemberOnly} onChange={(event) => setForm({ ...form, isMemberOnly: event.target.checked })} />Member-only resource</label>
            <div className="flex justify-end gap-3 border-t pt-4">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600">Cancel</button>
              <button disabled={saving || uploadingFile} className="rounded-lg bg-navy-900 px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save Resource'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
