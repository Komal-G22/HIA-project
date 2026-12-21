'use client';

import React, { useState, useEffect } from 'react';
import SafeImage from '@/frontend/components/common/SafeImage';
import ProfilePhoto from '@/frontend/components/common/ProfilePhoto';
import {
  Sliders,
  Save,
  CheckCircle2,
  Users,
  Award,
  TrendingUp,
  Megaphone,
  Upload,
  Image as ImageIcon,
  Globe,
  Trash2,
} from 'lucide-react';
import StructuredContentEditor, { MediaLibraryProvider } from '@/frontend/components/admin/StructuredContentEditor';
import { ABOUT_PPT_DRAFT } from '@/lib/cms/aboutPptDraft';
import { officeBearerValueForSave, officeBearerProfiles, withOfficeBearerProfileDetails } from '@/lib/cms/officeBearerContent';

const CMS_PAGE_OPTIONS = [
  { key: 'home_hero', title: 'Homepage Hero', section: 'HOME' },
  { key: 'home_statistics', title: 'Homepage Statistics', section: 'HOME' },
  { key: 'home_cms', title: 'Homepage Sections and Gallery', section: 'HOME' },
  { key: 'about_cms', title: 'Who We Are', section: 'ABOUT' },
  { key: 'industries_cms', title: 'Industries', section: 'INDUSTRIES' },
  { key: 'contact_details', title: 'Contact Page', section: 'CONTACT' },
  { key: 'website_messages', title: 'Navigation, Footer and Homepage Messages', section: 'GENERAL' },
  { key: 'office_bearers_2026_2028', title: 'Office Bearers', section: 'ABOUT' },
  { key: 'management_committee_2026_2028', title: 'Management Committee', section: 'ABOUT' },
];

function parseStoredValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function ContentPreview({ value, label = 'Content' }: { value: unknown; label?: string }) {
  const title = label.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
  if (Array.isArray(value)) {
    return (
      <div className="space-y-3">
        {value.map((item, index) => (
          <div key={index} className="rounded-lg border border-slate-200 p-3">
            <ContentPreview value={item} label={`${title} ${index + 1}`} />
          </div>
        ))}
      </div>
    );
  }
  if (value && typeof value === 'object') {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {Object.entries(value).map(([key, item]) => (
          <div key={key} className="rounded-lg bg-slate-50 p-3">
            <ContentPreview value={item} label={key} />
          </div>
        ))}
      </div>
    );
  }
  if (typeof value === 'string') {
    if (/image|banner|logo|photo/i.test(label) && /^(https?:\/\/|\/|blob:)/i.test(value)) {
      return (
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">{title}</p>
          <SafeImage src={value} alt={title} className="max-h-48 rounded-lg border border-slate-200 object-contain" />
        </div>
      );
    }
    return (
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">{title}</p>
        <p className="whitespace-pre-wrap break-words text-xs text-slate-800">{value || '—'}</p>
      </div>
    );
  }
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">{title}</p>
      <p className="text-xs text-slate-800">{String(value ?? '—')}</p>
    </div>
  );
}

function TranslationReviewRow({
  item,
  onSaveKannada,
  onSaveEnglish,
  onGenerate,
}: {
  item: any;
  onSaveKannada: (text: string, sourceHash: string) => Promise<{ cacheInvalidated: boolean }>;
  onSaveEnglish: (text: string, sourceHash: string) => Promise<{ cacheInvalidated: boolean }>;
  onGenerate: (text: string, sourceLanguage: 'en' | 'kn', targetLanguage: 'en' | 'kn', sourceHash?: string) => Promise<string>;
}) {
  const [sourceText, setSourceText] = useState(item.sourceText || '');
  const [text, setText] = useState(item.currentApprovedText || item.aiDraftText || '');
  const [saving, setSaving] = useState<'english' | 'kannada' | null>(null);
  const [generating, setGenerating] = useState<'english' | 'kannada' | null>(null);
  const [englishDirty, setEnglishDirty] = useState(false);
  const [kannadaDirty, setKannadaDirty] = useState(false);
  const [messages, setMessages] = useState<{ english: string; kannada: string }>({ english: '', kannada: '' });

  useEffect(() => {
    setSourceText(item.sourceText || '');
    setEnglishDirty(false);
  }, [item.sourceText]);

  useEffect(() => {
    setText(item.currentApprovedText || item.aiDraftText || '');
    setKannadaDirty(false);
  }, [item.currentApprovedText, item.aiDraftText, item.currentSourceHash, item.reviewStatus]);

  const save = async (language: 'english' | 'kannada') => {
    setSaving(language);
    setMessages((current) => ({ ...current, [language]: '' }));
    try {
      if (!item.sourceVerified || typeof item.currentSourceHash !== 'string') {
        throw new Error('The current English source could not be verified. Reload the content before saving.');
      }
      if (language === 'kannada' && englishDirty) {
        throw new Error('Save the English source before approving its Kannada translation.');
      }
      const result = language === 'english'
        ? await onSaveEnglish(sourceText, item.currentSourceHash)
        : await onSaveKannada(text, item.currentSourceHash);
      if (language === 'english') setEnglishDirty(false);
      else setKannadaDirty(false);
      setMessages((current) => ({
        ...current,
        [language]: result.cacheInvalidated
          ? language === 'kannada'
            ? 'Kannada translation approved and public pages refreshed.'
            : 'English source saved and public pages refreshed.'
          : language === 'kannada'
            ? 'Kannada translation was saved, but public page cache refresh failed. Visitors may still see cached content.'
            : 'English source was saved, but public page cache refresh failed. Visitors may still see cached content.',
      }));
    } catch (error) {
      setMessages((current) => ({ ...current, [language]: error instanceof Error ? error.message : 'Unable to save changes.' }));
    } finally {
      setSaving(null);
    }
  };

  const generate = async (sourceLanguage: 'en' | 'kn') => {
    const targetLanguage = sourceLanguage === 'en' ? 'kn' : 'en';
    const messageKey = targetLanguage === 'en' ? 'english' : 'kannada';
    if (sourceLanguage === 'en' && !item.sourceVerified) {
      setMessages((current) => ({
        ...current,
        kannada: 'The current English source could not be verified, so a Kannada draft cannot be generated.',
      }));
      return;
    }
    if (sourceLanguage === 'en' && englishDirty) {
      setMessages((current) => ({
        ...current,
        kannada: 'Save the English source before generating a Kannada draft.',
      }));
      return;
    }
    setGenerating(targetLanguage === 'en' ? 'english' : 'kannada');
    setMessages((current) => ({ ...current, [messageKey]: '' }));
    try {
      const draft = await onGenerate(
        sourceLanguage === 'en' ? sourceText : text,
        sourceLanguage,
        targetLanguage,
        sourceLanguage === 'en' ? item.currentSourceHash : undefined
      );
      if (targetLanguage === 'kn') {
        setText(draft);
        setKannadaDirty(true);
      }
      else setSourceText(draft);
      setMessages((current) => ({
        ...current,
        [messageKey]: 'AI draft ready. It is not approved until you save it.',
      }));
    } catch (error) {
      const key = targetLanguage === 'en' ? 'english' : 'kannada';
      setMessages((current) => ({ ...current, [key]: error instanceof Error ? error.message : 'Translation could not be generated.' }));
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-2 border-b border-slate-100 pb-4 text-xs">
      <h4 className="font-bold text-slate-800">{item.title || 'Uncategorized Content'}</h4>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <div>
        <textarea
          value={sourceText}
          onChange={(e) => { setSourceText(e.target.value); setEnglishDirty(true); }}
          onBlur={() => { if (englishDirty && !kannadaDirty && !['REVIEWED', 'NEEDS_REVIEW'].includes(item.reviewStatus)) void generate('en'); }}
          readOnly={!item.sourceEditable || !item.sourceVerified}
          rows={3}
          aria-label={`English content: ${item.title || item.key}`}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 read-only:bg-slate-50"
        />
        <div className="flex flex-wrap items-center justify-between mt-2 gap-2">
          <span role="status" className="text-[10px] text-slate-500">{messages.english}</span>
          <div className="flex gap-2">
            <button type="button" disabled={saving !== null || generating !== null} onClick={() => void generate('kn')} className="px-2.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg font-semibold disabled:opacity-50">{generating === 'english' ? 'Translating…' : 'Translate from Kannada'}</button>
            <button type="button" disabled={saving !== null || generating !== null || !item.sourceVerified} onClick={() => void save('english')} className="px-3 py-1.5 border border-navy-900 text-navy-900 rounded-lg font-bold disabled:opacity-50">{saving === 'english' ? 'Saving…' : 'Save English'}</button>
          </div>
        </div>
        {!item.sourceVerified && (
          <p role="status" className="mt-2 text-[10px] text-amber-800">
            Current English source could not be verified. Saving or approving translations is disabled.
          </p>
        )}
      </div>
      <div>
        <p className="mb-1 text-[10px] font-bold text-slate-600">
          {item.currentApprovedText
            ? 'Current approved Kannada'
            : item.aiDraftText || kannadaDirty
              ? 'Kannada draft — not approved'
              : 'New Kannada translation'}
        </p>
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); setKannadaDirty(true); }}
          onBlur={() => { if (kannadaDirty && !englishDirty && item.englishReviewStatus !== 'REVIEWED') void generate('kn'); }}
          rows={3}
          aria-label={`Kannada content: ${item.title || item.key}`}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
        />
        <div className="flex items-center justify-between mt-2 gap-2">
          <span role="status" className="text-[10px] text-slate-500">
            {messages.kannada || (item.reviewStatus === 'REVIEWED' && item.sourceHashMatches
              ? 'Approved for the current English source'
              : item.reviewStatus === 'NEEDS_REVIEW' || item.reviewStatus === 'STALE' || !item.sourceHashMatches
                ? 'Previous Kannada is outdated and is not shown publicly'
                : item.reviewStatus === 'AUTO'
                  ? 'AI generated — not manually approved'
                  : 'Not approved')}
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={saving !== null || generating !== null || englishDirty || !item.sourceVerified} onClick={() => void generate('en')} className="px-2.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg font-semibold disabled:opacity-50">{generating === 'kannada' ? 'Translating…' : 'Generate Kannada draft'}</button>
            <button
              type="button"
              disabled={
                saving !== null ||
                generating !== null ||
                !item.sourceVerified ||
                englishDirty ||
                !text.trim() ||
                (['NEEDS_REVIEW', 'STALE'].includes(item.reviewStatus) &&
                  text.trim() === item.previousApprovedText?.trim())
              }
              onClick={() => void save('kannada')}
              className="px-3 py-1.5 bg-navy-900 text-white rounded-lg font-bold disabled:opacity-50"
            >
              {saving === 'kannada' ? 'Saving…' : 'Save Kannada / Approve'}
            </button>
          </div>
        </div>
        {item.previousApprovedText && !item.currentApprovedText && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="mb-1 text-[10px] font-bold text-amber-900">Previous approved Kannada — outdated reference</p>
            <p className="whitespace-pre-wrap text-xs text-amber-950">{item.previousApprovedText}</p>
          </div>
        )}
      </div>
      </div>
      <p className="text-[10px] text-slate-400">
        Review status: {item.sourceHashMatches ? item.reviewStatus : `${item.reviewStatus} — source mismatch`}
      </p>
    </div>
  );
}

export default function AdminContentPage() {
  const [stats, setStats] = useState<any>({});

  const [officeBearers, setOfficeBearers] = useState<any[]>([]);
  const [officeBearerFormat, setOfficeBearerFormat] = useState<'array' | 'object'>('object');
  const [officeBearerEnvelope, setOfficeBearerEnvelope] = useState<Record<string, any>>({});
  const [officeBearerUpload, setOfficeBearerUpload] = useState<{ index: number; progress: number } | null>(null);
  const [officeBearerMessage, setOfficeBearerMessage] = useState('');
  const [officeBearerTeamName, setOfficeBearerTeamName] = useState('');
  const [officeBearerTenure, setOfficeBearerTenure] = useState('');
  const [managementCommittee, setManagementCommittee] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [cmsKey, setCmsKey] = useState('home_hero');
  const [cmsTitle, setCmsTitle] = useState('Homepage Hero');
  const [cmsSection, setCmsSection] = useState('HOME');
  const [cmsValue, setCmsValue] = useState('{}');
  const [cmsPublished, setCmsPublished] = useState(false);
  const [cmsContents, setCmsContents] = useState<Record<string, any>>({});
  const [cmsEntries, setCmsEntries] = useState<any[]>([]);
  const [cmsHistory, setCmsHistory] = useState<any[]>([]);
  const [cmsPreview, setCmsPreview] = useState<any>(null);
  const [mediaAssets, setMediaAssets] = useState<any[]>([]);
  const [translations, setTranslations] = useState<any[]>([]);
  const [uploadKey, setUploadKey] = useState('home-banner');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/content?all=true');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load CMS content');
      if (data.contents) {
        setCmsContents(data.contents);
        setCmsEntries(data.entries || []);
        const requestedKey = new URLSearchParams(window.location.search).get('key');
        const initialKey = requestedKey || cmsKey;
        const selectedOption = CMS_PAGE_OPTIONS.find((option) => option.key === initialKey);
        const selectedEntry = (data.entries || []).find((entry: any) => entry.key === initialKey);
        if (selectedOption || selectedEntry) {
          setCmsKey(initialKey);
          setCmsTitle(selectedEntry?.title || selectedOption?.title || initialKey);
          setCmsSection(selectedEntry?.section || selectedOption?.section || 'GENERAL');
        }
        if (data.contents[initialKey] !== undefined) {
          setCmsValue(JSON.stringify(data.contents[initialKey], null, 2));
        } else {
          setCmsValue(JSON.stringify({}, null, 2));
        }
        setCmsPublished(Boolean(selectedEntry?.isPublished));
        await loadCmsHistory(initialKey);
        if (data.contents.home_statistics) setStats(data.contents.home_statistics);
        if (data.contents.office_bearers_2026_2028) {
          const bearerContent = data.contents.office_bearers_2026_2028;
          if (Array.isArray(bearerContent)) {
            setOfficeBearerFormat('array');
            setOfficeBearerEnvelope({});
            setOfficeBearers(officeBearerProfiles(bearerContent));
          } else if (bearerContent && Array.isArray(bearerContent.officeBearers)) {
            setOfficeBearerFormat('object');
            setOfficeBearerEnvelope(bearerContent);
            setOfficeBearerTeamName(typeof bearerContent.teamName === 'string' ? bearerContent.teamName : '');
            setOfficeBearerTenure(typeof bearerContent.tenure === 'string' ? bearerContent.tenure : '');
            setOfficeBearers(officeBearerProfiles(bearerContent.officeBearers));
          }
        }
        if (data.contents.management_committee_2026_2028) setManagementCommittee(data.contents.management_committee_2026_2028);
      }

      const [mediaRes, translationRes] = await Promise.all([
        fetch('/api/media'),
        fetch('/api/translations'),
      ]);
      const mediaData = await mediaRes.json();
      const translationData = await translationRes.json();
      if (mediaData.assets) setMediaAssets(mediaData.assets);
      if (translationData.translations) setTranslations(translationData.translations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadCmsHistory = async (key: string) => {
    const res = await fetch(`/api/content?key=${encodeURIComponent(key)}&history=true`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load content history');
    setCmsHistory(data.revisions || []);
  };

  const handleCmsKeyChange = (key: string) => {
    const option = CMS_PAGE_OPTIONS.find((item) => item.key === key);
    const entry = cmsEntries.find((item) => item.key === key);
    setCmsKey(key);
    setCmsTitle(entry?.title || option?.title || key);
    setCmsSection(entry?.section || option?.section || 'GENERAL');
    setCmsPublished(Boolean(entry?.isPublished));
    setCmsValue(JSON.stringify(cmsContents[key] ?? {}, null, 2));
    setCmsHistory([]);
    setCmsPreview(null);
    loadCmsHistory(key).catch((error) => alert(error.message));
  };

  const handleSaveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'home_statistics',
          value: stats,
        }),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Error updating content');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOfficeBearers = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'office_bearers_2026_2028',
          value: officeBearerValueForSave(
            officeBearerFormat === 'array' ? [] : officeBearerEnvelope,
            officeBearerTeamName,
            officeBearerTenure,
            officeBearers
          ),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not save office bearer details.');
      setSaveSuccess(true);
      setOfficeBearerMessage('Office bearer details saved and published.');
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setOfficeBearerMessage(err instanceof Error ? err.message : 'Error updating content.');
    } finally {
      setSaving(false);
    }
  };

  const updateOfficeBearer = (index: number, updates: Record<string, unknown>) => {
    setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...updates } : item));
  };

  const handleCmsAction = async (
    action: 'draft' | 'publish' | 'unpublish' | 'restore',
    revisionId?: string
  ) => {
    setSaving(true);
    try {
      let value: unknown;
      if (action !== 'unpublish' && action !== 'restore') {
        try {
          value = JSON.parse(cmsValue);
        } catch {
          alert('Content must be valid JSON.');
          return;
        }
      }
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          key: cmsKey,
          title: cmsTitle,
          section: cmsSection,
          revisionId,
          value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save content');
      if (action === 'publish' || action === 'restore') {
        const savedValue =
          action === 'restore' ? parseStoredValue(data.updated.value) : value;
        setCmsContents({ ...cmsContents, [cmsKey]: savedValue });
        setCmsEntries((current) => {
          const next = current.filter((entry) => entry.key !== cmsKey);
          return [
            {
              key: cmsKey,
              title: cmsTitle,
              section: cmsSection,
              isPublished: data.updated.isPublished,
              updatedAt: data.updated.updatedAt,
            },
            ...next,
          ];
        });
        setCmsPublished(Boolean(data.updated.isPublished));
      } else if (action === 'unpublish') {
        setCmsPublished(false);
        setCmsEntries((current) =>
          current.map((entry) =>
            entry.key === cmsKey ? { ...entry, isPublished: false } : entry
          )
        );
      }
      await loadCmsHistory(cmsKey);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (action === 'restore' && data.updated) {
        setCmsValue(JSON.stringify(parseStoredValue(data.updated.value), null, 2));
      }
    } catch (error: any) {
      alert(error.message || 'Failed to save content');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCmsSection = (event: React.FormEvent) => {
    event.preventDefault();
    return handleCmsAction('publish');
  };

  const handlePreviewCms = (value: unknown = parseStoredValue(cmsValue), title = cmsTitle) => {
    setCmsPreview({ value, title });
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('key', uploadKey);
      form.append('altText', uploadAlt);
      const res = await fetch('/api/media', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload image');
      setMediaAssets((current) => [data.asset, ...current]);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      alert(error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveMedia = async (id: string) => {
    if (!confirm('Remove this media asset?')) return;
    const res = await fetch(`/api/media?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMediaAssets((current) => current.filter((asset) => asset.id !== id));
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to remove image');
    }
  };

  const handleTranslationReview = async (id: string, text: string, sourceHash: string) => {
    const res = await fetch('/api/translations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, translatedText: text, sourceHash }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save translation');
    }
    setTranslations((current) =>
      current.map((item) => item.id === id
        ? {
            ...item,
            ...data.translation,
            sourceText: item.sourceText,
            currentSourceHash: data.sourceHash,
            sourceHashMatches: true,
            currentApprovedText: data.translation.reviewedText,
            previousApprovedText: null,
            aiDraftText: null,
          }
        : item)
    );
    return { cacheInvalidated: data.cacheInvalidated === true };
  };

  const handleEnglishSourceSave = async (id: string, sourceText: string, sourceHash: string) => {
    const res = await fetch('/api/translations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'source', id, sourceText, sourceHash }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save English source');
    setTranslations((current) => current.map((item) => item.key === data.translation.key
      ? {
          ...item,
          sourceText: data.sourceText,
          baselineSourceText: data.translation.sourceText,
          sourceHash: data.translation.sourceHash,
          currentSourceHash: data.sourceHash,
          sourceHashMatches: true,
          reviewStatus: data.translation.reviewStatus,
          currentApprovedText: null,
          previousApprovedText: data.translation.reviewedText,
          aiDraftText: null,
          englishReviewStatus: item.key.startsWith('dom-') ? 'REVIEWED' : item.englishReviewStatus,
        }
      : item));
    return { cacheInvalidated: data.cacheInvalidated === true };
  };

  const handleGenerateTranslation = async (
    id: string,
    text: string,
    sourceLanguage: 'en' | 'kn',
    targetLanguage: 'en' | 'kn',
    sourceHash?: string
  ) => {
    const res = await fetch('/api/translations', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate', id, text, sourceLanguage, targetLanguage, sourceHash }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Translation could not be generated');
    return data.draft as string;
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
        <p className="text-xs font-semibold text-slate-600">Loading website configuration...</p>
      </div>
    );
  }

  const cmsStructuredValue = parseStoredValue(cmsValue);
  const cmsKeyOptions = [
    ...CMS_PAGE_OPTIONS,
    ...cmsEntries
      .filter((entry) => !CMS_PAGE_OPTIONS.some((option) => option.key === entry.key))
      .map((entry) => ({
        key: entry.key,
        title: entry.title || entry.key,
        section: entry.section || 'GENERAL',
      })),
  ];

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 leading-tight">
          Website Content Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Edit homepage statistics, Office Bearers (2026–2028), and executive committee information.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Website content updated successfully! Public pages reflect the new information immediately.</span>
        </div>
      )}

      <div id="homepage" className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <Globe className="w-5 h-5 text-royal-700" />
          Website Page & Section Editor
        </h3>
        <form onSubmit={handleSaveCmsSection} className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Website Page / Section</label>
            <select
              value={cmsKey}
              onChange={(event) => handleCmsKeyChange(event.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            >
              {cmsKeyOptions.map((option) => (
                <option key={option.key} value={option.key}>{option.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Page / Section Title</label>
            <input
              value={cmsTitle}
              onChange={(event) => setCmsTitle(event.target.value)}
              maxLength={200}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Website Section</label>
            <select value={cmsSection} onChange={(e) => setCmsSection(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg">
              <option value="HOME">Home</option>
              <option value="ABOUT">About Us</option>
              <option value="INDUSTRIES">Industries</option>
              <option value="CONTACT">Contact</option>
              <option value="FOOTER">Footer</option>
              <option value="GENERAL">General</option>
            </select>
          </div>
          <div className="flex items-center gap-2 self-end pb-2 font-bold text-slate-700">
            <span className={`rounded-full px-2.5 py-1 text-[10px] ${cmsPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {cmsPublished ? 'Currently published' : 'Not published'}
            </span>
          </div>
          {cmsKey === 'about_cms' && (
            <div className="lg:col-span-2 flex flex-col gap-2 rounded-xl border border-royal-100 bg-royal-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-slate-700">
                Content prepared from the HIA presentation is available for the description, images and history.
                Loading it only changes this editor; nothing is saved until you choose Save Draft or Publish.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('Replace the description, images, introduction and history in this editor with the presentation content?')) return;
                  const current = cmsStructuredValue && typeof cmsStructuredValue === 'object' ? cmsStructuredValue : {};
                  setCmsValue(JSON.stringify({ ...(current && typeof current === 'object' && !Array.isArray(current) ? current as object : {}), ...ABOUT_PPT_DRAFT }, null, 2));
                }}
                className="shrink-0 rounded-lg bg-royal-700 px-3 py-2 text-[11px] font-bold text-white"
              >
                Load presentation content
              </button>
            </div>
          )}
          <div className="lg:col-span-2">
            <MediaLibraryProvider
              assets={mediaAssets}
              onUploaded={(asset) => setMediaAssets((current) => [asset, ...current])}
            >
              <StructuredContentEditor
                label="Page Content"
                value={cmsStructuredValue}
                onChange={(value) => setCmsValue(JSON.stringify(value, null, 2))}
              />
            </MediaLibraryProvider>
          </div>
          <div className="lg:col-span-2 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleCmsAction('draft')}
              className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl disabled:opacity-50"
            >
              <Save className="w-4 h-4 inline mr-2" /> Save Draft
            </button>
            <button
              type="button"
              onClick={() => handlePreviewCms()}
              className="px-4 py-2 border border-royal-200 text-royal-800 font-bold rounded-xl"
            >
              Preview
            </button>
            {cmsPublished && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  if (window.confirm('Unpublish this content from the public website?')) {
                    handleCmsAction('unpublish');
                  }
                }}
                className="px-4 py-2 border border-red-200 text-red-700 font-bold rounded-xl disabled:opacity-50"
              >
                Unpublish
              </button>
            )}
            <button type="submit" disabled={saving} className="px-5 py-2 bg-navy-900 text-white font-bold rounded-xl disabled:opacity-50">
              <Globe className="w-4 h-4 inline mr-2" /> Save & Publish
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h4 className="mb-3 text-xs font-bold text-navy-900">Revision History</h4>
          <div className="space-y-2">
            {cmsHistory.map((revision) => (
              <div key={revision.id} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-700">
                    {revision.action} · {new Date(revision.createdAt).toLocaleString()}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Edited by {revision.editedBy || 'Unknown'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handlePreviewCms(revision.value, `${cmsTitle} (${revision.action})`)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-[10px] font-bold text-slate-700"
                  >
                    Preview Version
                  </button>
                  {revision.action !== 'DRAFT' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Restore this saved version and publish it immediately?')) {
                          handleCmsAction('restore', revision.id);
                        }
                      }}
                      className="rounded-lg bg-royal-700 px-3 py-1.5 text-[10px] font-bold text-white"
                    >
                      Restore Previous Version
                    </button>
                  )}
                </div>
              </div>
            ))}
            {cmsHistory.length === 0 && (
              <p className="text-[11px] text-slate-500">No saved drafts or published revisions for this section.</p>
            )}
          </div>
        </div>
      </div>

      <div id="media" className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-royal-700" />
          Logo, Banner & Section Images
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Media Key</label>
            <input value={uploadKey} onChange={(e) => setUploadKey(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Image Description</label>
            <input value={uploadAlt} onChange={(e) => setUploadAlt(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Image</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} disabled={uploading} className="w-full" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
          {mediaAssets.map((asset) => (
            <div key={asset.id} className="border border-slate-200 rounded-xl p-2">
              <SafeImage src={asset.url} alt={asset.altText || asset.originalName || 'CMS media image'} className="h-24 w-full rounded-lg bg-white object-contain p-1" />
              <p className="mt-2 truncate text-[10px] font-bold text-slate-600">{asset.key}</p>
              <button type="button" onClick={() => handleRemoveMedia(asset.id)} className="mt-2 text-[10px] text-red-600 font-bold flex items-center gap-1">
                <Trash2 className="w-3 h-3" /> Remove
              </button>
            </div>
          ))}
          {mediaAssets.length === 0 && <p className="text-xs text-slate-500 col-span-full">No uploaded CMS images.</p>}
        </div>
      </div>

      <div id="translations" className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6">
          Language &amp; Content Management
        </h3>
        <p className="-mt-4 mb-5 text-xs text-slate-500">Manage website content in English and Kannada with automatic AI translation.</p>
        <div className="sticky top-0 z-10 grid grid-cols-1 lg:grid-cols-2 gap-3 bg-white py-2 text-xs font-bold text-slate-600 border-b border-slate-200">
          <div>English</div><div>ಕನ್ನಡ (Kannada)</div>
        </div>
        <div className="space-y-4">
          {translations.map((item) => (
            <TranslationReviewRow
              key={item.id}
              item={item}
              onSaveKannada={(text, sourceHash) => handleTranslationReview(item.id, text, sourceHash)}
              onSaveEnglish={(text, sourceHash) => handleEnglishSourceSave(item.id, text, sourceHash)}
              onGenerate={(text, source, target, sourceHash) =>
                handleGenerateTranslation(item.id, text, source, target, sourceHash)
              }
            />
          ))}
          {translations.length === 0 && (
            <p className="text-xs text-slate-500">No Kannada translation entries require review.</p>
          )}
        </div>
      </div>

      {/* 1. HOMEPAGE STATISTICS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-royal-700" />
          Homepage Statistics & Impact Counters (Editable)
        </h3>

        <form onSubmit={handleSaveStats} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Total Member Industries</label>
              <input
                type="text"
                value={stats.totalMemberIndustries || ''}
                onChange={(e) => setStats({ ...stats, totalMemberIndustries: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Acres Developed</label>
              <input
                type="text"
                value={stats.industrialAcresDeveloped || ''}
                onChange={(e) => setStats({ ...stats, industrialAcresDeveloped: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Workforce Employed</label>
              <input
                type="text"
                value={stats.directEmploymentGenerated || ''}
                onChange={(e) => setStats({ ...stats, directEmploymentGenerated: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Annual Economic Output</label>
              <input
                type="text"
                value={stats.annualExportTurnover || ''}
                onChange={(e) => setStats({ ...stats, annualExportTurnover: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 text-lime" /> Save Statistics
            </button>
          </div>
        </form>
      </div>

      {/* 2. OFFICE BEARERS 2026-2028 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h3 className="text-base font-bold text-navy-900 pb-3 border-b border-slate-100 mb-6 flex items-center gap-2">
          <Award className="w-5 h-5 text-royal-700" />
          Office Bearers 2026–2028 (About Us Page)
        </h3>

        <form onSubmit={handleSaveOfficeBearers} className="space-y-6 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Team Name</label>
              <input
                type="text"
                value={officeBearerTeamName}
                onChange={(e) => setOfficeBearerTeamName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tenure</label>
              <input
                type="text"
                value={officeBearerTenure}
                onChange={(e) => setOfficeBearerTenure(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="space-y-4">
            {officeBearers.map((ob, idx) => (
              <div key={ob.id || idx} className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <div className="flex flex-col items-center gap-2">
              {ob.image ? <ProfilePhoto src={ob.image} name={ob.name || 'Office bearer'} size="preview" /> : <div className="flex h-20 w-20 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white text-center text-[10px] text-slate-500">No photo</div>}
                  <label className="cursor-pointer rounded-lg border border-royal-700 bg-white px-3 py-2 text-center text-[11px] font-bold text-royal-700 hover:bg-royal-50">
                    {ob.image ? 'Change photo' : 'Select file'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={officeBearerUpload !== null} onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      if (!file) return;
                      const previewUrl = URL.createObjectURL(file);
                      const previous = ob.image || '';
                      setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, image: previewUrl } : item));
                      const onComplete = (url: string | null) => {
                        URL.revokeObjectURL(previewUrl);
                        setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, image: url || previous } : item));
                      };
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
                        onComplete(null);
                        setOfficeBearerMessage(file.size > 5 * 1024 * 1024 ? 'Images must be 5 MB or smaller.' : 'Choose a JPG, PNG or WebP image.');
                        return;
                      }
                      const form = new FormData(); form.append('file', file); form.append('key', 'office-bearers'); form.append('altText', ob.name || 'Office bearer');
                      const request = new XMLHttpRequest(); request.open('POST', '/api/media');
                      setOfficeBearerUpload({ index: idx, progress: 0 }); setOfficeBearerMessage('Uploading photograph…');
                      request.upload.onprogress = (progressEvent) => { if (progressEvent.lengthComputable) setOfficeBearerUpload({ index: idx, progress: Math.round(progressEvent.loaded / progressEvent.total * 100) }); };
                      request.onload = () => {
                        setOfficeBearerUpload(null);
                        let result: any = {}; try { result = JSON.parse(request.responseText); } catch { /* invalid response */ }
                        if (request.status < 200 || request.status >= 300 || !result.asset?.url) { onComplete(null); setOfficeBearerMessage(result.error || 'Photograph upload failed.'); return; }
                        onComplete(result.asset.url); setOfficeBearerMessage('Photograph uploaded. Save the office bearer details to publish it.');
                      };
                      request.onerror = () => { setOfficeBearerUpload(null); onComplete(null); setOfficeBearerMessage('Photograph upload failed. Check your connection and try again.'); };
                      request.send(form);
                    }} />
                  </label>
                  {ob.image && <button type="button" className="text-[11px] font-semibold text-red-600 hover:underline" onClick={() => setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, image: '' } : item))}>Remove photo</button>}
                  {officeBearerUpload?.index === idx && <span className="text-[10px] text-slate-500">Uploading {officeBearerUpload.progress}%</span>}
                </div>
                <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block font-bold text-slate-700">Name<input type="text" value={ob.name || ''} onChange={(e) => setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, name: e.target.value } : item))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700">Designation<input type="text" value={ob.designation || ''} onChange={(e) => setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, designation: e.target.value } : item))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700 sm:col-span-2">Biography (English)<textarea rows={3} maxLength={2000} value={ob.biography?.en || ''} onChange={(e) => setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, biography: { ...(item.biography || {}), en: e.target.value } } : item))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700 sm:col-span-2">ಜೀವನಚರಿತ್ರೆ (ಕನ್ನಡ)<textarea rows={3} maxLength={2000} value={ob.biography?.kn || ''} onChange={(e) => setOfficeBearers((current) => current.map((item, itemIndex) => itemIndex === idx ? { ...item, biography: { ...(item.biography || {}), kn: e.target.value } } : item))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700 sm:col-span-2">Professional background (English)<textarea rows={3} maxLength={4000} value={ob.professionalBackground?.en || ''} onChange={(event) => updateOfficeBearer(idx, { professionalBackground: { ...(ob.professionalBackground || {}), en: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700 sm:col-span-2">Professional background (Kannada)<textarea rows={3} maxLength={4000} value={ob.professionalBackground?.kn || ''} onChange={(event) => updateOfficeBearer(idx, { professionalBackground: { ...(ob.professionalBackground || {}), kn: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700">Education & qualifications (English)<textarea rows={2} maxLength={4000} value={ob.education?.en || ''} onChange={(event) => updateOfficeBearer(idx, { education: { ...(ob.education || {}), en: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700">Education & qualifications (Kannada)<textarea rows={2} maxLength={4000} value={ob.education?.kn || ''} onChange={(event) => updateOfficeBearer(idx, { education: { ...(ob.education || {}), kn: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700">Achievements (English)<textarea rows={2} maxLength={4000} value={ob.achievements?.en || ''} onChange={(event) => updateOfficeBearer(idx, { achievements: { ...(ob.achievements || {}), en: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700">Achievements (Kannada)<textarea rows={2} maxLength={4000} value={ob.achievements?.kn || ''} onChange={(event) => updateOfficeBearer(idx, { achievements: { ...(ob.achievements || {}), kn: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" /></label>
                  <label className="block font-bold text-slate-700 sm:col-span-2">Image URL<input type="text" inputMode="url" value={typeof ob.image === 'string' && ob.image.startsWith('blob:') ? '' : typeof ob.image === 'string' ? ob.image : ''} onChange={(e) => updateOfficeBearer(idx, { image: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" placeholder="https://… or /uploads/…" /></label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:col-span-2"><input type="checkbox" checked={ob.isPublished !== false} onChange={(event) => updateOfficeBearer(idx, { isPublished: event.target.checked })} className="h-4 w-4 rounded border-slate-300" /> Publish this profile on the public About page</label>
                  <button type="button" onClick={() => setOfficeBearers((current) => current.filter((_, itemIndex) => itemIndex !== idx))} className="justify-self-start rounded-lg px-3 py-2 text-[11px] font-bold text-red-600 hover:bg-red-50">Remove office bearer</button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setOfficeBearers((current) => [...current, withOfficeBearerProfileDetails({ id: crypto.randomUUID(), name: '', designation: '', image: '', biography: { en: '', kn: '' }, professionalBackground: { en: '', kn: '' }, education: { en: '', kn: '' }, achievements: { en: '', kn: '' }, isPublished: false }, current.length)])} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-bold text-slate-700 hover:bg-slate-50">Add office bearer</button>
            <p role="status" className="text-xs text-slate-600">{officeBearerMessage}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving || officeBearerUpload !== null}
              onClick={async () => {
                setOfficeBearerMessage('');
                try {
                  const response = await fetch('/api/content?key=office_bearers_2026_2028&all=true', { cache: 'no-store' });
                  const result = await response.json();
                  if (!response.ok) throw new Error(result.error || 'Could not reload saved office bearer details.');
                  const saved = result.content;
                  if (Array.isArray(saved)) {
                    setOfficeBearerFormat('array');
                    setOfficeBearerEnvelope({});
                    setOfficeBearers(officeBearerProfiles(saved));
                  } else {
                    setOfficeBearerFormat('object');
                    setOfficeBearerEnvelope(saved && typeof saved === 'object' ? saved : {});
                    setOfficeBearers(Array.isArray(saved?.officeBearers) ? officeBearerProfiles(saved.officeBearers) : []);
                    setOfficeBearerTeamName(typeof saved?.teamName === 'string' ? saved.teamName : '');
                    setOfficeBearerTenure(typeof saved?.tenure === 'string' ? saved.tenure : '');
                  }
                } catch (error) {
                  setOfficeBearerMessage(error instanceof Error ? error.message : 'Could not reload saved details.');
                }
              }}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >Cancel edits</button>
            <button
              type="submit"
              disabled={saving || officeBearerUpload !== null}
              className="px-5 py-2 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 text-lime" /> Update Office Bearers
            </button>
          </div>
        </form>
      </div>
      {cmsPreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-900/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cms-preview-title"
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="cms-preview-title" className="text-lg font-black text-navy-900">
                Content Preview: {cmsPreview.title}
              </h2>
              <button
                type="button"
                onClick={() => setCmsPreview(null)}
                className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <ContentPreview value={cmsPreview.value} />
          </div>
        </div>
      )}
    </div>
  );
}
