'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Search } from 'lucide-react';
import { INDUSTRY_CATEGORIES } from '@/lib/industryCategories';

type Company = { id: string; name: string; membershipNo: string | null; sector: string; productsServices: string; overview: string | null; description: string; status: string; isPublic: boolean };
const categoryByName = new Map<string, string>(INDUSTRY_CATEGORIES.map((category) => [category.en, category.id]));

export default function AdminIndustryCategoriesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/industry-categories', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load members.');
      setCompanies(result.companies || []);
      setDrafts(Object.fromEntries((result.companies || []).map((company: Company) => [company.id, categoryByName.get(company.sector) || ''])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load members.');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);
  const filtered = useMemo(() => companies.filter((company) => `${company.name} ${company.membershipNo || ''} ${company.sector}`.toLowerCase().includes(search.toLowerCase())), [companies, search]);
  const unassignedCount = companies.filter((company) => !categoryByName.has(company.sector)).length;

  const save = async (company: Company) => {
    setSaving(company.id); setError(''); setNotice('');
    const categoryId = drafts[company.id] || null;
    try {
      const response = await fetch('/api/admin/industry-categories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ companyId: company.id, categoryId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save assignment.');
      setCompanies((current) => current.map((item) => item.id === company.id ? { ...item, sector: result.sector } : item));
      setNotice(`Saved category for ${company.name}.`);
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Could not save assignment.'); }
    finally { setSaving(null); }
  };

  const categoryCounts = INDUSTRY_CATEGORIES.map((category) => ({ ...category, count: companies.filter((company) => company.sector === category.en).length }));
  return <main className="mx-auto max-w-7xl space-y-6">
    <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-royal-800">Members Directory</p>
      <h1 className="mt-1 text-2xl font-black text-navy-900">Industry category management</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">Assign existing company records to the industry that matches their verified business activity. Existing company IDs, membership codes, accounts and approval status are preserved. Unclear records stay unassigned for review.</p>
    </header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {loading ? <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" />Loading existing companies…</div> : <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {categoryCounts.map((category) => <article key={category.id} className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="text-sm font-bold text-navy-900">{category.en}</h2><p className="mt-1 text-xs text-slate-500">{category.count} existing company{category.count === 1 ? '' : 'ies'} assigned</p></article>)}
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-bold text-navy-900">Company assignments</h2><p className="mt-1 text-xs text-slate-500">{companies.length} existing records · {unassignedCount} unassigned or requiring review</p></div>
          <label className="relative block sm:w-80"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or member code" className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm" /></label>
        </header>
        <div className="divide-y divide-slate-100">
          {filtered.map((company) => {
            const currentCategory = categoryByName.get(company.sector);
            const assignmentUnchanged = currentCategory
              ? (drafts[company.id] ?? '') === currentCategory
              : (drafts[company.id] ?? '') === '' && company.sector === 'Not specified';
            return <article key={company.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)_auto] md:items-center">
              <div className="min-w-0"><h3 className="break-words text-sm font-bold text-navy-900">{company.name}</h3><p className="mt-0.5 text-xs text-slate-500">{company.membershipNo || 'No membership code'} · {company.status}{company.isPublic ? ' · Public' : ' · Hidden'}</p><p className="mt-1 line-clamp-2 text-xs text-slate-600">{company.overview || company.productsServices || company.description || 'No business activity details are available. Review before assigning.'}</p></div>
              <div><label htmlFor={`category-${company.id}`} className="mb-1 block text-[11px] font-semibold text-slate-600">{currentCategory ? 'Assigned industry' : `Unassigned · current value: ${company.sector}`}</label><select id={`category-${company.id}`} value={drafts[company.id] ?? ''} onChange={(event) => setDrafts((current) => ({ ...current, [company.id]: event.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">Unassigned (review needed)</option>{INDUSTRY_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.en}</option>)}</select></div>
              <button type="button" disabled={saving === company.id || assignmentUnchanged} onClick={() => void save(company)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{saving === company.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save</button>
            </article>;
          })}
          {filtered.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No existing companies match this search.</p>}
        </div>
      </section>
    </>}
  </main>;
}
