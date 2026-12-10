'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pencil, X, Save, Loader2, CheckCircle2, ExternalLink } from 'lucide-react';
import StructuredContentEditor, {
  MediaLibraryProvider,
  type MediaLibraryAsset,
} from '@/frontend/components/admin/StructuredContentEditor';
import { HOME_PAGE_DEFAULTS } from '@/lib/cms/siteContentDefaults';
import { PUBLIC_MESSAGE_DEFAULTS } from '@/lib/cms/publicMessageDefaults';

type TabId = 'hero' | 'statistics' | 'textEn' | 'textKn' | 'sections';

const TABS: Array<{ id: TabId; label: string; help: string }> = [
  {
    id: 'hero',
    label: 'Hero banner',
    help: 'Background image of the top banner. Headline fields left empty use the wording from the "All text" tabs (so English and Kannada stay separate); filling them in overrides both languages.',
  },
  {
    id: 'statistics',
    label: 'Statistics',
    help: 'The four figures shown in the "At a glance" section.',
  },
  {
    id: 'textEn',
    label: 'All text (English)',
    help: 'Every heading, label and button on the homepage, in English.',
  },
  {
    id: 'textKn',
    label: 'All text (Kannada)',
    help: 'Every heading, label and button on the homepage, in Kannada.',
  },
  {
    id: 'sections',
    label: 'Sections & gallery',
    help: 'Show or hide sections, change their order (0 = first), and edit the photo gallery.',
  },
];

const STAT_DEFAULTS = {
  totalMemberIndustries: '450+',
  industrialAcresDeveloped: '3,200+',
  directEmploymentGenerated: '65,000+',
  annualExportTurnover: '₹4,800 Cr+',
};

const DATA_LINKS = [
  { href: '/admin/announcements', label: 'Announcements bar' },
  { href: '/admin/events', label: 'Upcoming events' },
  { href: '/admin/members', label: 'Featured member industries' },
  { href: '/admin/opportunities', label: 'Latest opportunities' },
];

function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function mergeDefaults(defaults: any, saved: any): any {
  if (isPlainObject(defaults)) {
    if (!isPlainObject(saved)) return defaults;
    return Object.fromEntries(
      Object.keys({ ...defaults, ...saved }).map((key) => [
        key,
        key in saved ? (key in defaults ? mergeDefaults(defaults[key], saved[key]) : saved[key]) : defaults[key],
      ])
    );
  }
  if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : defaults;
  return saved === undefined || saved === null ? defaults : saved;
}

export default function HomePageAdminEditor() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>('hero');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [mediaAssets, setMediaAssets] = useState<MediaLibraryAsset[]>([]);

  const [hero, setHero] = useState<Record<string, unknown>>({});
  const [statistics, setStatistics] = useState<Record<string, unknown>>(STAT_DEFAULTS);
  const [messages, setMessages] = useState<any>(PUBLIC_MESSAGE_DEFAULTS);
  const [sections, setSections] = useState<any>(HOME_PAGE_DEFAULTS);

  // Only admins ever see the edit button.
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active) setIsAdmin(data?.user?.role === 'ADMIN');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [contentRes, mediaRes] = await Promise.all([
        fetch('/api/content?all=true', { cache: 'no-store' }),
        fetch('/api/media', { cache: 'no-store' }),
      ]);
      const data = await contentRes.json();
      if (!contentRes.ok) throw new Error(data.error || 'Could not load page content.');
      const contents = data.contents || {};
      const mergedMessages = mergeDefaults(PUBLIC_MESSAGE_DEFAULTS, contents.website_messages);
      const savedHero = isPlainObject(contents.home_hero) ? contents.home_hero : {};
      setHero({
        heading: savedHero.heading || '',
        headingHighlight: savedHero.headingHighlight || '',
        headingEnd: savedHero.headingEnd || '',
        description: savedHero.description || '',
        bannerImage: savedHero.bannerImage || '',
      });
      setStatistics(mergeDefaults(STAT_DEFAULTS, contents.home_statistics));
      setMessages(mergedMessages);
      setSections(mergeDefaults(HOME_PAGE_DEFAULTS, contents.home_cms));
      if (mediaRes.ok) {
        const media = await mediaRes.json();
        if (Array.isArray(media.assets)) setMediaAssets(media.assets);
      }
    } catch (err: any) {
      setError(err.message || 'Could not load page content.');
    } finally {
      setLoading(false);
    }
  }, []);

  const openEditor = () => {
    setOpen(true);
    load();
  };

  const save = async () => {
    const payloads: Record<TabId, { key: string; title: string; section: string; value: unknown }> = {
      hero: { key: 'home_hero', title: 'Homepage Hero', section: 'HOME', value: hero },
      statistics: { key: 'home_statistics', title: 'Homepage Statistics', section: 'HOME', value: statistics },
      textEn: {
        key: 'website_messages',
        title: 'Navigation, Footer and Homepage Messages',
        section: 'GENERAL',
        value: messages,
      },
      textKn: {
        key: 'website_messages',
        title: 'Navigation, Footer and Homepage Messages',
        section: 'GENERAL',
        value: messages,
      },
      sections: { key: 'home_cms', title: 'Homepage Sections and Gallery', section: 'HOME', value: sections },
    };
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish', ...payloads[tab] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save changes.');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) return null;

  const activeTab = TABS.find((item) => item.id === tab)!;

  return (
    <>
      <button
        type="button"
        onClick={openEditor}
        className="fixed bottom-6 right-6 z-[60] inline-flex items-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-bold text-navy-900 shadow-xl hover:brightness-95"
      >
        <Pencil className="h-4 w-4" />
        Edit this page
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex justify-end bg-black/40" onClick={() => setOpen(false)}>
          <aside
            className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            aria-label="Edit homepage"
          >
            <header className="flex items-center justify-between border-b border-slate-200 bg-navy-900 px-6 py-4 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-lime">Admin only</p>
                <h2 className="text-lg font-bold">Edit homepage</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 hover:bg-white/10"
                aria-label="Close editor"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <nav className="flex flex-wrap gap-2 border-b border-slate-200 px-6 py-3">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    tab === item.id ? 'bg-royal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <p className="mb-4 text-sm text-slate-600">{activeTab.help}</p>
              {error && (
                <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading current content…
                </div>
              ) : (
                <MediaLibraryProvider
                  assets={mediaAssets}
                  onUploaded={(asset) => setMediaAssets((current) => [asset, ...current])}
                >
                  {tab === 'hero' && (
                    <StructuredContentEditor label="Hero banner" value={hero} onChange={(v) => setHero(v as any)} />
                  )}
                  {tab === 'statistics' && (
                    <StructuredContentEditor
                      label="Statistics"
                      value={statistics}
                      onChange={(v) => setStatistics(v as any)}
                    />
                  )}
                  {tab === 'textEn' && (
                    <StructuredContentEditor
                      label="Homepage text (English)"
                      value={messages.en.home}
                      onChange={(v) => setMessages({ ...messages, en: { ...messages.en, home: v } })}
                    />
                  )}
                  {tab === 'textKn' && (
                    <StructuredContentEditor
                      label="Homepage text (Kannada)"
                      value={messages.kn.home}
                      onChange={(v) => setMessages({ ...messages, kn: { ...messages.kn, home: v } })}
                    />
                  )}
                  {tab === 'sections' && (
                    <StructuredContentEditor
                      label="Sections and gallery"
                      value={sections}
                      onChange={(v) => setSections(v)}
                    />
                  )}
                </MediaLibraryProvider>
              )}

              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-sm font-bold text-slate-800">Lists on this page</p>
                <p className="mb-3 text-xs text-slate-600">
                  These sections show live records. Edit them on their admin pages:
                </p>
                <ul className="grid grid-cols-2 gap-2">
                  {DATA_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-royal-700 hover:underline"
                      >
                        {item.label} <ExternalLink className="h-3 w-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
              <span className="text-xs text-slate-500">
                {saved ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-green-700">
                    <CheckCircle2 className="h-4 w-4" /> Saved and published
                  </span>
                ) : (
                  `Saving publishes the "${activeTab.label}" tab immediately.`
                )}
              </span>
              <button
                type="button"
                onClick={save}
                disabled={saving || loading}
                className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-royal-800 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </button>
            </footer>
          </aside>
        </div>
      )}
    </>
  );
}
