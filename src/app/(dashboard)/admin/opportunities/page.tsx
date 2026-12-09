'use client';

import { FormEvent, useEffect, useState } from 'react';
import { BriefcaseBusiness, Pencil, Plus, Search } from 'lucide-react';

interface CompanyOption {
  id: string;
  name: string;
}

interface Opportunity {
  id: string;
  title: string;
  companyId: string;
  company: { id: string; name: string };
  opportunityType: string;
  industrySector: string;
  location: string;
  employmentType: string;
  description: string;
  responsibilities: string;
  qualifications: string;
  skills: string;
  experience: string;
  salaryRange: string | null;
  vacancies: number;
  applicationOpeningDate: string;
  applicationDeadline: string;
  status: string;
}

const STATUSES = ['PENDING_APPROVAL', 'PUBLISHED', 'CLOSED', 'ARCHIVED'];
const TYPES = ['JOB', 'INTERNSHIP', 'APPRENTICESHIP', 'TRAINING'];

function dateInput(value?: string) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

export default function AdminOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Opportunity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState({
    title: '',
    companyId: '',
    opportunityType: 'JOB',
    industrySector: '',
    location: '',
    employmentType: 'Full-time',
    description: '',
    responsibilities: '',
    qualifications: '',
    skills: '',
    experience: '',
    salaryRange: '',
    vacancies: '1',
    applicationOpeningDate: new Date().toISOString().slice(0, 10),
    applicationDeadline: '',
    status: 'PUBLISHED',
  });

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/opportunities?admin=true');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to load opportunities.');
      setOpportunities(data.opportunities || []);
      setCompanies(data.companies || []);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to load opportunities.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const reset = () => {
    setEditing(null);
    setForm({
      title: '',
      companyId: companies[0]?.id || '',
      opportunityType: 'JOB',
      industrySector: '',
      location: '',
      employmentType: 'Full-time',
      description: '',
      responsibilities: '',
      qualifications: '',
      skills: '',
      experience: '',
      salaryRange: '',
      vacancies: '1',
      applicationOpeningDate: new Date().toISOString().slice(0, 10),
      applicationDeadline: '',
      status: 'PUBLISHED',
    });
  };

  const openCreate = () => {
    reset();
    setFormOpen(true);
  };

  const openEdit = (item: Opportunity) => {
    setEditing(item);
    setForm({
      title: item.title,
      companyId: item.companyId,
      opportunityType: item.opportunityType,
      industrySector: item.industrySector,
      location: item.location,
      employmentType: item.employmentType,
      description: item.description,
      responsibilities: item.responsibilities || '',
      qualifications: item.qualifications || '',
      skills: item.skills || '',
      experience: item.experience || '',
      salaryRange: item.salaryRange || '',
      vacancies: String(item.vacancies),
      applicationOpeningDate: dateInput(item.applicationOpeningDate),
      applicationDeadline: dateInput(item.applicationDeadline),
      status: item.status,
    });
    setFormOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const response = await fetch(
        editing ? `/api/opportunities/${editing.id}` : '/api/opportunities',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            vacancies: Number(form.vacancies),
            applicationOpeningDate: new Date(form.applicationOpeningDate).toISOString(),
            applicationDeadline: new Date(form.applicationDeadline).toISOString(),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save opportunity.');
      setFormOpen(false);
      setFeedback(editing ? 'Opportunity updated.' : 'Opportunity created.');
      await load();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to save opportunity.');
    } finally {
      setSaving(false);
    }
  };

  const visibleOpportunities = opportunities.filter((item) =>
    `${item.title} ${item.company?.name || ''} ${item.industrySector} ${item.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const textField = (
    key: keyof typeof form,
    label: string,
    options: { required?: boolean; type?: string } = {}
  ) => (
    <label className="block text-sm font-semibold">
      {label}
      <input
        required={options.required}
        type={options.type || 'text'}
        value={form[key]}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1 w-full rounded-lg border p-2"
      />
    </label>
  );

  const textArea = (key: 'description' | 'responsibilities' | 'qualifications' | 'skills' | 'experience', label: string) => (
    <label className="block text-sm font-semibold">
      {label}
      <textarea rows={3} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="mt-1 w-full rounded-lg border p-2" />
    </label>
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-navy-900">Jobs and Opportunities</h1>
          <p className="mt-1 text-sm text-slate-500">Review and manage opportunities posted by HIA member companies.</p>
        </div>
        <button onClick={openCreate} disabled={!companies.length} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          <Plus className="h-4 w-4" /> Add Opportunity
        </button>
      </header>

      {feedback && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">{feedback}</p>}

      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <Search className="h-4 w-4 text-slate-400" />
        <input aria-label="Search opportunities" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search opportunities" className="w-full outline-none" />
      </div>

      {loading ? (
        <p className="py-12 text-center text-slate-500">Loading opportunities…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="p-4">Opportunity</th><th className="p-4">Company</th><th className="p-4">Deadline</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleOpportunities.map((item) => (
                <tr key={item.id}>
                  <td className="p-4"><div className="flex items-start gap-3"><BriefcaseBusiness className="mt-0.5 h-4 w-4 text-royal-700" /><div><p className="font-bold text-navy-900">{item.title}</p><p className="text-xs text-slate-500">{item.opportunityType} · {item.industrySector}</p></div></div></td>
                  <td className="p-4">{item.company?.name || 'Unknown company'}</td>
                  <td className="p-4">{new Date(item.applicationDeadline).toLocaleDateString()}</td>
                  <td className="p-4">{item.status.replaceAll('_', ' ')}</td>
                  <td className="p-4 text-right"><button aria-label={`Edit ${item.title}`} onClick={() => openEdit(item)} className="rounded-lg p-2 text-royal-700 hover:bg-royal-50"><Pencil className="h-4 w-4" /></button></td>
                </tr>
              ))}
              {visibleOpportunities.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No opportunities found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-900/60 p-4">
          <form onSubmit={save} className="my-8 max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-black text-navy-900">{editing ? 'Edit Opportunity' : 'Add Opportunity'}</h2>
            {textField('title', 'Title', { required: true })}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Company<select required value={form.companyId} onChange={(event) => setForm({ ...form, companyId: event.target.value })} className="mt-1 w-full rounded-lg border p-2">{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
              <label className="block text-sm font-semibold">Type<select value={form.opportunityType} onChange={(event) => setForm({ ...form, opportunityType: event.target.value })} className="mt-1 w-full rounded-lg border p-2">{TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {textField('industrySector', 'Industry sector', { required: true })}
              {textField('location', 'Location', { required: true })}
              {textField('employmentType', 'Employment type', { required: true })}
              {textField('salaryRange', 'Salary range')}
            </div>
            {textArea('description', 'Description')}
            {textArea('responsibilities', 'Responsibilities')}
            {textArea('qualifications', 'Qualifications')}
            {textArea('skills', 'Skills')}
            {textArea('experience', 'Experience')}
            <div className="grid gap-4 sm:grid-cols-3">
              {textField('vacancies', 'Vacancies', { required: true, type: 'number' })}
              {textField('applicationOpeningDate', 'Opening date', { required: true, type: 'date' })}
              {textField('applicationDeadline', 'Application deadline', { required: true, type: 'date' })}
            </div>
            <label className="block text-sm font-semibold">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="mt-1 w-full rounded-lg border p-2">{STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label>
            <div className="flex justify-end gap-3 border-t pt-4">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600">Cancel</button>
              <button disabled={saving} className="rounded-lg bg-navy-900 px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save Opportunity'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
