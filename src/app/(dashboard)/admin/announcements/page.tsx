'use client';

import React, { useState, useEffect } from 'react';
import SafeImage from '@/frontend/components/common/SafeImage';
import {
  Megaphone,
  Plus,
  Search,
  Trash2,
  Edit,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock,
  X,
  Zap,
  Calendar,
  Globe,
  RefreshCw,
} from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  publishedAt: string;
  expiresAt: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal States
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formPriority, setFormPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');
  const [formExpiresAt, setFormExpiresAt] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Translations preview state
  const [translationsPreview, setTranslationsPreview] = useState<Record<string, { title: string; content: string }> | null>(null);
  const [loadingTranslations, setLoadingTranslations] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMessage({ type, text });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/announcements?all=true');
      const data = await res.json();
      if (data.announcements) {
        setAnnouncements(data.announcements);
      }
    } catch (err: any) {
      showFeedback('error', 'Failed to load announcements: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormTitle('');
    setFormContent('');
    setFormPriority('NORMAL');
    setFormExpiresAt('');
    setFormImageUrl('');
    setUploadingImage(false);
    setFormIsActive(true);
    setActiveAnnouncement(null);
  };

  const uploadAnnouncementImage = async (file?: File) => {
    if (!file) return;
    setUploadingImage(true);
    setFeedbackMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('key', 'announcements');
      form.append('altText', file.name);
      const response = await fetch('/api/media', { method: 'POST', body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.asset?.url) throw new Error(data.error || 'Announcement image upload failed.');
      setFormImageUrl(data.asset.url);
      showFeedback('success', 'Image uploaded. Save the announcement to publish it.');
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Announcement image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const openCreateModal = () => {
    resetForm();
    setCreateModalOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setActiveAnnouncement(item);
    setFormTitle(item.title);
    setFormContent(item.content);
    setFormPriority(item.priority);
    setFormExpiresAt(item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '');
    setFormImageUrl(item.imageUrl || '');
    setFormIsActive(item.isActive);
    setEditModalOpen(true);
  };

  const openViewModal = async (item: Announcement) => {
    setActiveAnnouncement(item);
    setViewModalOpen(true);
    setLoadingTranslations(true);
    setTranslationsPreview(null);

    // Fetch live translations for this announcement across all languages
    try {
      const langs = ['kn'];
      const previewData: Record<string, { title: string; content: string }> = {};

      await Promise.all(
        langs.map(async (lang) => {
          try {
            const res = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                language: lang,
                targetLanguage: lang,
                items: [
                  { key: `announcement:${item.id}:title`, text: item.title },
                  { key: `announcement:${item.id}:content`, text: item.content },
                ],
              }),
            });
            const result = await res.json();
            if (result.translations) {
              previewData[lang] = {
                title: result.translations[`announcement:${item.id}:title`] || item.title,
                content: result.translations[`announcement:${item.id}:content`] || item.content,
              };
            }
          } catch {
            // fallback gracefully
          }
        })
      );

      setTranslationsPreview(previewData);
    } catch (err) {
      console.warn('Failed to load translations preview:', err);
    } finally {
      setLoadingTranslations(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      showFeedback('error', 'Title and content are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle.trim(),
          content: formContent.trim(),
          priority: formPriority,
          expiresAt: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
          imageUrl: formImageUrl || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback('success', 'Announcement published! Dynamic multilingual pre-translation scheduled.');
        setCreateModalOpen(false);
        resetForm();
        fetchAnnouncements();
      } else {
        showFeedback('error', data.error || 'Failed to create announcement');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAnnouncement) return;
    if (!formTitle.trim() || !formContent.trim()) {
      showFeedback('error', 'Title and content are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/announcements/${activeAnnouncement.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle.trim(),
          content: formContent.trim(),
          priority: formPriority,
          isActive: formIsActive,
          expiresAt: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
          imageUrl: formImageUrl || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback('success', 'Announcement updated and cached translations refreshed.');
        setEditModalOpen(false);
        resetForm();
        fetchAnnouncements();
      } else {
        showFeedback('error', data.error || 'Failed to update announcement');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: Announcement) => {
    try {
      const res = await fetch(`/api/announcements/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback('success', `Announcement "${item.title}" is now ${!item.isActive ? 'Active' : 'Inactive'}.`);
        fetchAnnouncements();
      } else {
        showFeedback('error', data.error || 'Failed to toggle status');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This will also remove all cached multilingual translations.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback('success', 'Announcement and translations deleted successfully.');
        fetchAnnouncements();
      } else {
        showFeedback('error', data.error || 'Failed to delete announcement');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    }
  };

  // Filtered list
  const filteredAnnouncements = announcements.filter((a) => {
    const matchesSearch =
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === 'ALL' || a.priority === priorityFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && a.isActive) ||
      (statusFilter === 'INACTIVE' && !a.isActive);
    return matchesSearch && matchesPriority && matchesStatus;
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-red-100 text-red-800 border border-red-200">
            <Zap className="w-3 h-3 text-red-600 fill-current" />
            Urgent
          </span>
        );
      case 'HIGH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            High
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
            Normal
          </span>
        );
    }
  };

  const languageLabels: Record<string, string> = {
    kn: 'Kannada (ಕನ್ನಡ)'
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Megaphone className="w-5 h-5 text-royal-700" />
            <span className="text-[11px] font-mono font-bold uppercase text-royal-700 tracking-wider">
              Secretariat Broadcast System
            </span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Announcements & Ticker Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish, edit, and manage public ticker notices with automated multilingual AI translations across 5 languages.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-royal-700 hover:bg-royal-800 text-white font-bold text-xs rounded-xl shadow transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-lime" />
          New Announcement
        </button>
      </div>

      {/* Feedback Toast */}
      {feedbackMessage && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedbackMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedbackMessage.text}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search announcements by title or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-royal-700"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-700"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="NORMAL">Normal</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-700"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>

          <button
            onClick={fetchAnnouncements}
            className="p-2 border border-slate-300 hover:bg-slate-50 text-slate-600 rounded-xl text-xs"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Announcements Table */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading announcements...</p>
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-navy-900">No Announcements Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery || priorityFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'No announcements match the selected filter criteria.'
              : 'No announcements have been created yet. Click "New Announcement" above to publish the first one.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-4">Published Date</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Live Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAnnouncements.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getPriorityBadge(item.priority)}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-navy-900 text-sm mb-0.5">{item.title}</div>
                      <p className="text-slate-500 line-clamp-1 text-[11px]">{item.content}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(item.publishedAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                      {item.expiresAt ? (
                        <div className="flex items-center gap-1.5 text-amber-700 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(item.expiresAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      ) : (
                        <span className="text-slate-400 font-normal">Does not expire</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(item)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          item.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                        title="Click to toggle active status"
                      >
                        <span className={`w-2 h-2 rounded-full ${item.isActive ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'}`} />
                        {item.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openViewModal(item)}
                          className="p-1.5 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-lg transition-colors"
                          title="View Announcement & Multilingual Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 text-slate-600 hover:text-royal-700 hover:bg-royal-50 rounded-lg transition-colors"
                          title="Edit Announcement"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Announcement"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-royal-700" />
                <h3 className="text-base font-black text-navy-900">New Announcement</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Announcement Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BESCOM Planned Power Interruption Schedule for Harohalli Phase 2"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-700 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Announcement Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detailed notice text, timing, affected zones, instructions, contact points..."
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-700"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Announcement Image</label>
                <label className="inline-flex cursor-pointer items-center rounded-lg bg-royal-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                  {uploadingImage ? 'Uploading…' : 'Choose from Device'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingImage} className="sr-only" onChange={(event) => { void uploadAnnouncementImage(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
                </label>
                <p className="mt-1 text-[11px] text-slate-500">JPG, PNG or WebP, up to 5 MB. Or enter an image URL.</p>
                <input
                  type="url"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
                {formImageUrl && (
                  <SafeImage src={formImageUrl} alt="Announcement preview" className="mt-3 w-full h-40 object-cover rounded-xl border border-slate-200" />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority Level</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold"
                  >
                    <option value="NORMAL">Normal (Standard broadcast)</option>
                    <option value="HIGH">High (Important update)</option>
                    <option value="URGENT">Urgent (Emergency / Immediate action)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Expiration Date <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formExpiresAt}
                    onChange={(e) => setFormExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200 text-blue-900 flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-royal-700 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong>Translation Guarantee:</strong> On save, Gemini AI translates this notice into Kannada in the background using Next.js 15 durable processing.
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="px-5 py-2 bg-royal-700 hover:bg-royal-800 text-white font-bold rounded-xl shadow flex items-center gap-1.5"
                >
                  {submitting ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editModalOpen && activeAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-royal-700" />
                <h3 className="text-base font-black text-navy-900">Edit Announcement</h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Announcement Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-700 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Announcement Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-700"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Announcement Image</label>
                <label className="inline-flex cursor-pointer items-center rounded-lg bg-royal-700 px-3 py-2 text-xs font-bold text-white">
                  {uploadingImage ? 'Uploading…' : 'Choose from Device'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingImage} className="sr-only" onChange={(event) => { void uploadAnnouncementImage(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
                </label>
                <p className="mt-1 text-[11px] text-slate-500">JPG, PNG or WebP, up to 5 MB. Or enter an image URL.</p>
                <input
                  type="url"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
                {formImageUrl && (
                  <SafeImage src={formImageUrl} alt="Announcement preview" className="mt-3 w-full h-40 object-cover rounded-xl border border-slate-200" />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority Level</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expiration Date</label>
                  <input
                    type="datetime-local"
                    value={formExpiresAt}
                    onChange={(e) => setFormExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editIsActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-royal-700 focus:ring-royal-700 h-4 w-4"
                />
                <label htmlFor="editIsActive" className="font-bold text-slate-700 cursor-pointer">
                  Display actively on homepage and public tickers
                </label>
              </div>

              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 text-amber-900 flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong>Automatic Cache Invalidation:</strong> Editing this notice invalidates old cached translations and triggers re-translation for Kannada.
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="px-5 py-2 bg-royal-700 hover:bg-royal-800 text-white font-bold rounded-xl shadow flex items-center gap-1.5"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW & MULTILINGUAL PREVIEW MODAL */}
      {viewModalOpen && activeAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-royal-700" />
                <h3 className="text-base font-black text-navy-900">Announcement Details</h3>
              </div>
              <button
                onClick={() => setViewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Status and Priority Header */}
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  {getPriorityBadge(activeAnnouncement.priority)}
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                    activeAnnouncement.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {activeAnnouncement.isActive ? 'Live on Ticker' : 'Inactive'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  Published: {new Date(activeAnnouncement.publishedAt).toLocaleString('en-IN')}
                </div>
              </div>

              {/* English Source */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase mb-1">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  English (Source Text)
                </div>
                <h4 className="text-base font-black text-navy-900 mb-2">{activeAnnouncement.title}</h4>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line">{activeAnnouncement.content}</p>
              </div>

              {/* Multilingual Translation Previews */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-navy-900 pt-2 border-t border-slate-100">
                  <Globe className="w-4 h-4 text-royal-700" />
                  Multilingual AI Translations (Live from Neon PostgreSQL Cache)
                </div>

                {loadingTranslations ? (
                  <div className="text-center py-6 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="animate-spin rounded-full h-6 w-6 border-2 border-royal-700 border-t-transparent mx-auto mb-2"></div>
                    <p className="text-[11px] text-slate-500">Querying Kannada translation...</p>
                  </div>
                ) : translationsPreview ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {['kn'].map((lang) => {
                      const trans = translationsPreview[lang];
                      return (
                        <div key={lang} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
                          <div className="text-[11px] font-bold text-royal-800 mb-1 flex items-center justify-between">
                            <span>{languageLabels[lang] || lang}</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono">
                              Cached
                            </span>
                          </div>
                          <div className="font-bold text-navy-900 text-xs mb-1">
                            {trans?.title || activeAnnouncement.title}
                          </div>
                          <div className="text-slate-600 text-[11px] line-clamp-3">
                            {trans?.content || activeAnnouncement.content}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">Translation preview unavailable.</p>
                )}
              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setViewModalOpen(false);
                    openEditModal(activeAnnouncement);
                  }}
                  className="px-4 py-2 bg-royal-700 hover:bg-royal-800 text-white font-bold rounded-xl flex items-center gap-1.5"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit This Notice
                </button>
                <button
                  type="button"
                  onClick={() => setViewModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
