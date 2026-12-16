'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import {
  Calendar,
  Plus,
  Users,
  Eye,
  EyeOff,
  Trash2,
  Download,
  CheckCircle2,
  X,
  Building2,
  Clock,
  MapPin,
  Tag,
  Pencil,
} from 'lucide-react';

export default function AdminEventsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Event Modal State
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-11-20');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('01:00 PM');
  const [venue, setVenue] = useState('HIA Conference Hall, Harohalli 2nd Phase');
  const [registrationFee, setRegistrationFee] = useState('1000');
  const [registrationClosingDate, setRegistrationClosingDate] = useState('2026-11-19');
  const [maxCapacity, setMaxCapacity] = useState('100');
  const [maxParticipantsPerCompany, setMaxParticipantsPerCompany] = useState('2');
  const [description, setDescription] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [organizerInfo, setOrganizerInfo] = useState('Harohalli Industrial Association (HIA)');
  const [isParticipantNamesPublic, setIsParticipantNamesPublic] = useState(true);
  const [isPublicVisible, setIsPublicVisible] = useState(true);
  const [eventStatus, setEventStatus] = useState('UPCOMING');
  const [highlights, setHighlights] = useState('');
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [activeEventType, setActiveEventType] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [formEventType, setFormEventType] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [eventSearch, setEventSearch] = useState('');
  const [gallery, setGallery] = useState<string[]>([]);
  const [dignitaries, setDignitaries] = useState('');
  const [attendeeInfo, setAttendeeInfo] = useState('');

  // Registrants View Modal
  const [viewRegistrantsEvent, setViewRegistrantsEvent] = useState<any>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/events?admin=true');
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formEventType === 'PAST' && (!title.trim() || !date)) return;
    setSaving(true);

    try {
      const payload = {
        eventType: formEventType,
        title,
        date,
        startTime: formEventType === 'PAST' ? '' : startTime,
        endTime: formEventType === 'PAST' ? '' : endTime,
        venue: venue || null,
        ...(formEventType === 'UPCOMING' ? {
          registrationFee: Number(registrationFee),
          registrationClosingDate,
          maxCapacity: Number(maxCapacity),
          maxParticipantsPerCompany: Number(maxParticipantsPerCompany),
        } : {}),
        description,
        organizerInfo,
        bannerImage,
        highlights,
        gallery,
        dignitaries: dignitaries || null,
        attendeeInfo: attendeeInfo || null,
        isParticipantNamesPublic,
        isPublicVisible,
        ...(editingEvent
          ? {
              isPublicVisible,
              status: eventStatus,
            }
          : {}),
      };
      const res = await fetch(editingEvent ? `/api/events/${editingEvent.id}` : '/api/events', {
        method: editingEvent ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setNewModalOpen(false);
        setEditingEvent(null);
        fetchEvents();
      } else {
        alert(data.error || `Failed to ${editingEvent ? 'update' : 'create'} event`);
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setSaving(false);
    }
  };

  const openCreateEvent = () => {
    setFormEventType(activeEventType);
    const baseDate = new Date();
    if (activeEventType === 'PAST') baseDate.setDate(baseDate.getDate() - 1);
    else baseDate.setDate(baseDate.getDate() + 1);
    const dateValue = `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, '0')}-${String(baseDate.getDate()).padStart(2, '0')}`;
    setDate(dateValue);
    setEditingEvent(null);
    setTitle('');
    setDate(dateValue);
    setStartTime('10:00 AM');
    setEndTime('01:00 PM');
    setVenue(activeEventType === 'PAST' ? '' : 'HIA Conference Hall, Harohalli 2nd Phase');
    setRegistrationFee('1000');
    const closeDate = new Date(baseDate);
    closeDate.setDate(closeDate.getDate() - 1);
    setRegistrationClosingDate(`${closeDate.getFullYear()}-${String(closeDate.getMonth() + 1).padStart(2, '0')}-${String(closeDate.getDate()).padStart(2, '0')}`);
    setMaxCapacity('100');
    setMaxParticipantsPerCompany('2');
    setDescription('');
    setBannerImage('');
    setOrganizerInfo(activeEventType === 'PAST' ? '' : 'Harohalli Industrial Association (HIA)');
    setIsParticipantNamesPublic(true);
    setIsPublicVisible(true);
    setEventStatus('UPCOMING');
    setHighlights('');
    setGallery([]);
    setDignitaries('');
    setAttendeeInfo('');
    setNewModalOpen(true);
  };

  const openEditEvent = (event: any) => {
    setFormEventType(isPastEvent(event) ? 'PAST' : 'UPCOMING');
    setEditingEvent(event);
    setTitle(event.title || '');
    setDate(new Date(event.date).toISOString().slice(0, 10));
    setStartTime(event.startTime || '');
    setEndTime(event.endTime || '');
    setVenue(event.venue || '');
    setRegistrationFee(String(event.registrationFee ?? 0));
    setRegistrationClosingDate(event.registrationClosingDate ? new Date(event.registrationClosingDate).toISOString().slice(0, 10) : '');
    setMaxCapacity(String(event.maxCapacity ?? 100));
    setMaxParticipantsPerCompany(String(event.maxParticipantsPerCompany ?? 2));
    setDescription(event.description || '');
    setBannerImage(event.bannerImage || '');
    setOrganizerInfo(event.organizerInfo || '');
    setIsParticipantNamesPublic(Boolean(event.isParticipantNamesPublic));
    setIsPublicVisible(Boolean(event.isPublicVisible));
    setEventStatus(event.status || 'UPCOMING');
    setHighlights(typeof event.highlights === 'string' ? event.highlights : '');
    setGallery(Array.isArray(event.gallery) ? event.gallery : []);
    setDignitaries(event.dignitaries || '');
    setAttendeeInfo(event.attendeeInfo || '');
    setNewModalOpen(true);
  };

  const uploadEventImage = async (file: File, isGallery = false) => {
    const form = new FormData();
    form.append('file', file);
    form.append('key', 'events');
    form.append('altText', title || 'HIA event photograph');
    const response = await fetch('/api/media', { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok || !result.asset?.url) throw new Error(result.error || 'Image upload failed');
    if (isGallery) setGallery((items) => [...items, result.asset.url]);
    else setBannerImage(result.asset.url);
  };

  const togglePastPublication = async (event: any) => {
    const response = await fetch(`/api/events/${event.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicVisible: !event.isPublicVisible }),
    });
    if (response.ok) fetchEvents();
  };

  const isPastEvent = (event: any) => event.eventType === 'PAST' || (event.status === 'COMPLETED' && new Date(event.date) < new Date());
  const pastEvents = events.filter((event) => isPastEvent(event) && `${event.title} ${event.venue || ''} ${event.description || ''}`.toLowerCase().includes(eventSearch.toLowerCase()));
  const upcomingEvents = events.filter((event) => !isPastEvent(event) && `${event.title} ${event.venue || ''} ${event.description || ''}`.toLowerCase().includes(eventSearch.toLowerCase()));

  const toggleNamesVisibility = async (eventId: string, currentVal: boolean) => {
    try {
      const res = await fetch(`/api/events/${eventId}/toggle-names`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isParticipantNamesPublic: !currentVal }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchEvents();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      await fetch(`/api/events/${eventId}`, { method: 'DELETE' });
      fetchEvents();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCSV = (evt: any) => {
    let csv = 'Sl No,Company Name,Membership No,Participant 1 Name,Participant 1 Email,Participant 1 Phone,Participant 2 Name,Participant 2 Email,Participant 2 Phone,Total Amount,Payment Status\n';

    evt.registrations?.forEach((reg: any, idx: number) => {
      const p1 = reg.participants?.[0] || {};
      const p2 = reg.participants?.[1] || {};
      csv += `${idx + 1},"${reg.company?.name}","${reg.company?.membershipNo || ''}","${p1.fullName || ''}","${p1.email || ''}","${p1.phone || ''}","${p2.fullName || ''}","${p2.email || ''}","${p2.phone || ''}",${reg.totalAmount},${reg.paymentStatus}\n`;
    });

    const element = document.createElement('a');
    const file = new Blob([csv], { type: 'text/csv' });
    element.href = URL.createObjectURL(file);
    element.download = `${evt.slug}_registrations.csv`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Event Management Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create industrial workshops, configure 2-person participant quotas, manage privacy settings, and export attendee rosters.
          </p>
        </div>

        <button
          onClick={openCreateEvent}
          className="px-5 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4 text-lime" />
          {activeEventType === 'PAST' ? 'Add Past Event' : 'Create New Event'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-sm">
          {(['UPCOMING', 'PAST'] as const).map((type) => (
            <button key={type} onClick={() => setActiveEventType(type)} className={`px-4 py-2 rounded-lg text-xs font-bold ${activeEventType === type ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {type === 'UPCOMING' ? 'Upcoming Events' : 'Past Events'}
            </button>
          ))}
        </div>
        <input value={eventSearch} onChange={(event) => setEventSearch(event.target.value)} placeholder="Search events..." className="w-full sm:w-72 px-3 py-2 border border-slate-300 rounded-lg text-xs" />
      </div>

      {/* Events List Table */}
      {activeEventType === 'PAST' ? (
        loading ? <div className="text-center py-16 text-sm text-slate-500">Loading past events...</div> :
        pastEvents.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200"><Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" /><h3 className="font-bold text-navy-900">No past events yet</h3><p className="text-xs text-slate-500 mt-1">Add an event using its title and date; other details are optional.</p></div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {pastEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((event) => (
              <article key={event.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col sm:flex-row">
                {event.bannerImage && <SafeImage src={event.bannerImage} alt={event.title} className="w-full sm:w-40 h-36 object-cover" />}
                <div className="p-4 flex-1 min-w-0"><div className="flex justify-between gap-3"><h3 className="font-bold text-navy-900 truncate">{event.title}</h3><span className={`text-[10px] font-bold px-2 py-1 rounded h-fit ${event.isPublicVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{event.isPublicVisible ? 'Published' : 'Draft'}</span></div>
                  <p className="text-xs text-slate-500 mt-1">{new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}{event.venue ? ` · ${event.venue}` : ''}</p>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-2">{event.description || 'No description added.'}</p>
                  <div className="flex flex-wrap gap-2 mt-4"><Link href={`/events/${event.slug}`} target="_blank" className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">View details</Link><button onClick={() => togglePastPublication(event)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold">{event.isPublicVisible ? 'Unpublish' : 'Publish'}</button><button onClick={() => openEditEvent(event)} className="px-3 py-1.5 rounded-lg bg-royal-50 text-royal-700 text-xs font-semibold">Edit details</button><button onClick={() => handleDeleteEvent(event.id)} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold">Delete</button></div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading events...</p>
        </div>
      ) : upcomingEvents.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy-900 mb-1">No Events Published</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
            Click the button above to publish your first industrial workshop or conclave.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Event Title</th>
                  <th className="py-3 px-4">Date & Timings</th>
                  <th className="py-3 px-4">Fee / Person</th>
                  <th className="py-3 px-4">Registrations</th>
                  <th className="py-3 px-4">Public Names</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcomingEvents.map((evt) => {
                  const totalRegistrants = evt.registrations?.reduce(
                    (sum: number, r: any) => sum + (r.participants?.length || 0),
                    0
                  );

                  return (
                    <tr key={evt.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-navy-900">
                        <div>{evt.title}</div>
                        <span className="text-[10px] text-slate-400 font-normal">{evt.venue}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">
                          {new Date(evt.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <span className="text-[10px] text-slate-500">{evt.startTime} – {evt.endTime}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-navy-900">
                        {evt.registrationFee === 0 ? 'Complimentary' : `₹${evt.registrationFee}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-royal-800 bg-royal-50 px-2.5 py-1 rounded border border-royal-200 text-xs">
                          {evt.registrations?.length || 0} Companies ({totalRegistrants} Attendees)
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => toggleNamesVisibility(evt.id, evt.isParticipantNamesPublic)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                            evt.isParticipantNamesPublic
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                          title="Click to toggle whether attendee names are visible to the public or hidden"
                        >
                          {evt.isParticipantNamesPublic ? (
                            <>
                              <Eye className="w-3 h-3 text-emerald-600" /> Public
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3 text-amber-600" /> Masked
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setViewRegistrantsEvent(evt)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-navy-900 rounded-lg text-xs font-bold"
                        >
                          Roster
                        </button>
                        <button
                          onClick={() => handleExportCSV(evt)}
                          className="p-1.5 bg-royal-50 hover:bg-royal-100 text-royal-700 rounded-lg"
                          title="Export CSV"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditEvent(evt)}
                          className="p-1.5 bg-royal-50 hover:bg-royal-100 text-royal-700 rounded-lg"
                          title="Edit Event"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(evt.id)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
                          title="Delete Event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE EVENT MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setNewModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
              {formEventType === 'PAST' ? (editingEvent ? 'Edit Past Event' : 'Add Past Event') : (editingEvent ? 'Edit Industrial Event' : 'Create New Industrial Event')}
            </h3>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Energy Conservation & Solar Net Metering Clinic"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-royal-700"
                />
              </div>

              <div className={`grid grid-cols-1 gap-3 ${formEventType === 'UPCOMING' ? 'sm:grid-cols-3' : ''}`}>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                {formEventType === 'UPCOMING' && <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>}
                {formEventType === 'UPCOMING' && <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="text"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>}
              </div>

              {formEventType === 'UPCOMING' && <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Venue Location *</label>
                  <input
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Registration Closing Date</label>
                  <input
                    type="date"
                    required
                    value={registrationClosingDate}
                    onChange={(e) => setRegistrationClosingDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>}

              {formEventType === 'UPCOMING' && <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Registration Fee (₹ per person)</label>
                  <input
                    type="number"
                    required
                    value={registrationFee}
                    onChange={(e) => setRegistrationFee(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Capacity (Seats)</label>
                  <input
                    type="number"
                    required
                    value={maxCapacity}
                    onChange={(e) => setMaxCapacity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Participants / Company</label>
                  <input
                    type="number"
                    required
                    value={maxParticipantsPerCompany}
                    onChange={(e) => setMaxParticipantsPerCompany(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {formEventType === 'PAST' ? 'Event Image' : 'Event Banner Image'}
                </label>
                <input
                  type="text"
                  inputMode="url"
                  value={bannerImage}
                  onChange={(e) => setBannerImage(e.target.value)}
                  placeholder="https://… or /uploads/cms/events/…"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <p className="mt-1 text-xs text-slate-500">Use the uploaded image path or a public HTTP(S) image URL.</p>
                <label className="mt-2 inline-flex cursor-pointer rounded-lg border border-royal-700 px-3 py-2 text-xs font-bold text-royal-700">Choose from Device<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) { try { await uploadEventImage(file); } catch (error) { alert(error instanceof Error ? error.message : 'Image upload failed'); } } }} /></label>
                {bannerImage && (
                  <SafeImage
                    src={bannerImage}
                    alt={formEventType === 'PAST' ? 'Event image preview' : 'Event banner preview'}
                    className="mt-3 w-full h-40 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description & Agenda</label>
                <textarea
                  rows={4}
                  required={formEventType === 'UPCOMING'}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                ></textarea>
              </div>

              {formEventType === 'PAST' && <>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Event Photographs / Gallery</label>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={async (event) => { for (const file of Array.from(event.target.files || [])) { try { await uploadEventImage(file, true); } catch (error) { alert(error instanceof Error ? error.message : 'Image upload failed'); } } event.target.value = ''; }} className="block w-full text-xs" />
                  {gallery.length > 0 && <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3">{gallery.map((url, index) => <div key={`${url}-${index}`} className="relative"><SafeImage src={url} alt={`Event photograph ${index + 1}`} className="w-full h-20 object-cover rounded-lg" /><button type="button" onClick={() => setGallery((items) => items.filter((_, itemIndex) => itemIndex !== index))} className="absolute top-1 right-1 bg-white/90 rounded-full p-1" aria-label="Remove photograph"><X className="w-3 h-3" /></button></div>)}</div>}
                </div>
                <div className="grid sm:grid-cols-2 gap-3"><div><label className="block font-bold text-slate-700 mb-1">Dignitaries</label><textarea rows={2} value={dignitaries} onChange={(event) => setDignitaries(event.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div><div><label className="block font-bold text-slate-700 mb-1">Attendees / Participation</label><textarea rows={2} value={attendeeInfo} onChange={(event) => setAttendeeInfo(event.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div></div>
              </>}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Highlights</label>
                <textarea
                  rows={3}
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Organizer Information</label>
                <input
                  type="text"
                  value={organizerInfo}
                  onChange={(e) => setOrganizerInfo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              {editingEvent && formEventType === 'UPCOMING' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isPublicVisible}
                      onChange={(e) => setIsPublicVisible(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-royal-700"
                    />
                    Visible on the public website
                  </label>
                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    Event status
                    <select
                      value={eventStatus}
                      onChange={(e) => setEventStatus(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1"
                    >
                      <option value="UPCOMING">Upcoming</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </label>
                </div>
              )}
              {formEventType === 'PAST' && <label className="flex items-center gap-2 font-semibold text-slate-700"><input type="checkbox" checked={isPublicVisible} onChange={(event) => setIsPublicVisible(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-royal-700" />Publish on the public Events page</label>}

              {formEventType === 'UPCOMING' && <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="namesPublic"
                  checked={isParticipantNamesPublic}
                  onChange={(e) => setIsParticipantNamesPublic(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-royal-700"
                />
                <label htmlFor="namesPublic" className="font-semibold text-slate-700">
                  Allow participant names to be publicly visible on the event page (Section 7.D)
                </label>
              </div>}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50"
                >
                  {saving ? (editingEvent ? 'Saving...' : 'Publishing...') : editingEvent ? 'Save Changes' : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW REGISTRANTS ROSTER MODAL */}
      {viewRegistrantsEvent && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setViewRegistrantsEvent(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pb-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-navy-900">{viewRegistrantsEvent.title}</h3>
                <p className="text-xs text-slate-500">Official Registered Attendee Roster</p>
              </div>
              <button
                onClick={() => handleExportCSV(viewRegistrantsEvent)}
                className="px-3 py-1.5 bg-royal-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto text-xs">
              {viewRegistrantsEvent.registrations?.map((reg: any, idx: number) => (
                <div key={reg.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-navy-900 text-sm">
                      {idx + 1}. {reg.company?.name} ({reg.company?.membershipNo})
                    </span>
                    <span className="font-mono text-royal-700 font-bold">
                      Fee: ₹{reg.totalAmount} • {reg.paymentStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600">
                    {reg.participants?.map((p: any, pIdx: number) => (
                      <div key={p.id} className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <strong className="block text-navy-900">Participant {pIdx + 1}: {p.fullName}</strong>
                        <span>{p.designation} • {p.email} • {p.phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
