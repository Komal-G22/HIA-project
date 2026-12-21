'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import { useParams, useRouter } from 'next/navigation';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Tag,
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  UserCheck,
  Building2,
  Lock,
  X,
  CreditCard,
  Eye,
  EyeOff,
} from 'lucide-react';

interface EventDetail {
  id: string;
  title: string;
  slug: string;
  bannerImage: string | null;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string | null;
  registrationFee: number;
  registrationClosingDate: string | null;
  maxCapacity: number;
  maxParticipantsPerCompany: number;
  highlights: string;
  organizerInfo: string;
  isParticipantNamesPublic: boolean;
  status: string;
  eventType?: 'UPCOMING' | 'PAST';
  gallery?: string[];
  dignitaries?: string | null;
  attendeeInfo?: string | null;
}

export default function EventDetailPage() {
  const { errors: fieldErrors, validFields, validate, validateAll, getText } = useFieldValidation();
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [stats, setStats] = useState<any>({ totalCompanies: 0, totalParticipants: 0, availableCapacity: 0 });
  const [registeredRows, setRegisteredRows] = useState<any[]>([]);
  const [userCompanyRegistration, setUserCompanyRegistration] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Registration Modal State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [numParticipants, setNumParticipants] = useState(2);
  const [p1Name, setP1Name] = useState('');
  const [p1Designation, setP1Designation] = useState('');
  const [p1Email, setP1Email] = useState('');
  const [p1Phone, setP1Phone] = useState('');

  const [p2Name, setP2Name] = useState('');
  const [p2Designation, setP2Designation] = useState('');
  const [p2Email, setP2Email] = useState('');
  const [p2Phone, setP2Phone] = useState('');

  const [registering, setRegistering] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [registrationSuccess, setRegistrationSuccess] = useState<any>(null);

  useEffect(() => {
    fetchEventData();
  }, [id]);

  const fetchEventData = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch(`/api/events/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setEvent(null);
        setLoadError(res.status >= 500);
        return;
      }
      if (data.event) {
        setEvent(data.event);
        setStats(data.stats);
        setRegisteredRows(data.registeredRows || []);
        setUserCompanyRegistration(data.userCompanyRegistration);
      } else {
        setEvent(null);
      }
    } catch (err) {
      console.error(err);
      setEvent(null);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        // Pre-fill participant 1 with current user details if available
        if (data.user.role === 'MEMBER') {
          setP1Name(data.user.name || '');
          setP1Email(data.user.email || '');
          setP1Phone(data.user.phone || '');
        }
      }
    } catch {}
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    setRegistrationError('');
    const fields = {
      p1Name: { value: p1Name, rule: 'name' as const },
      p1Email: { value: p1Email, rule: 'email' as const },
      p1Phone: { value: p1Phone, rule: 'mobile' as const },
      ...(numParticipants === 2
        ? {
            p2Name: { value: p2Name, rule: 'name' as const },
            p2Email: { value: p2Email, rule: 'email' as const },
            p2Phone: { value: p2Phone, rule: 'mobile' as const },
          }
        : {}),
    };
    if (!validateAll(fields)) {
      setRegistrationError(getText('correctFields'));
      setRegistering(false);
      return;
    }

    const participantsPayload = [
      {
        fullName: p1Name,
        designation: p1Designation,
        email: p1Email,
        phone: p1Phone,
      },
    ];

    if (numParticipants === 2 && event && event.maxParticipantsPerCompany >= 2) {
      if (!p2Name || !p2Email || !p2Phone) {
        setRegistrationError(getText('requiredField'));
        setRegistering(false);
        return;
      }
      participantsPayload.push({
        fullName: p2Name,
        designation: p2Designation,
        email: p2Email,
        phone: p2Phone,
      });
    }

    try {
      const res = await fetch(`/api/events/${event?.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participants: participantsPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setRegistrationError(data.error || 'Registration failed');
      } else {
        setRegistrationSuccess(data);
        fetchEventData(); // Refresh list & counts
      }
    } catch (err: any) {
      setRegistrationError(err.message || 'Error processing registration');
    } finally {
      setRegistering(false);
    }
  };

  const toggleParticipantVisibility = async () => {
    if (!event || currentUser?.role !== 'ADMIN') return;
    try {
      const res = await fetch(`/api/events/${event.id}/toggle-names`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isParticipantNamesPublic: !event.isParticipantNamesPublic }),
      });
      const data = await res.json();
      if (data.success) {
        setEvent((prev) => (prev ? { ...prev, isParticipantNamesPublic: data.isParticipantNamesPublic } : null));
        fetchEventData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-sm font-semibold text-slate-600">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
          <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-navy-900 mb-2">
            {loadError ? 'Event details are temporarily unavailable' : 'Event Details Coming Soon'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {loadError
              ? 'We could not load this event right now. Please try again later.'
              : 'Detailed event information and online registrations will be available here soon. Please visit the Events page for upcoming announcements.'}
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white rounded-lg text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Events Calendar
          </Link>
        </div>
      </div>
    );
  }

  if (event.eventType === 'PAST') {
    const pastImages = [event.bannerImage, ...(event.gallery || [])].filter((image): image is string => Boolean(image));
    let pastHighlights: string[] = [];
    try { pastHighlights = JSON.parse(event.highlights || '[]'); } catch { pastHighlights = (event.highlights || '').split('\n').filter(Boolean); }
    return (
      <main className="min-h-screen bg-slate-50 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:text-navy-900 mb-6"><ArrowLeft className="w-4 h-4" /> Back to Events</Link>
          <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {pastImages[0] && <SafeImage src={pastImages[0]} alt={event.title} className="w-full h-56 sm:h-96 object-cover" />}
            <div className="p-6 sm:p-10">
              <p className="text-sm font-semibold text-royal-700 flex items-center gap-2"><CalendarIcon className="w-4 h-4" />{new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <h1 className="text-3xl sm:text-4xl font-black text-navy-900 mt-3">{event.title}</h1>
              {event.venue && <p className="text-sm text-slate-500 mt-3 flex items-center gap-2"><MapPin className="w-4 h-4" />{event.venue}</p>}
              {event.description && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-3">Event Overview</h2><p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{event.description}</p></section>}
              {pastHighlights.length > 0 && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-3">Highlights</h2><ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">{pastHighlights.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
              {event.organizerInfo && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-3">Organizers</h2><p className="text-sm text-slate-700 whitespace-pre-line">{event.organizerInfo}</p></section>}
              {event.dignitaries && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-3">Dignitaries</h2><p className="text-sm text-slate-700 whitespace-pre-line">{event.dignitaries}</p></section>}
              {event.attendeeInfo && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-3">Attendees</h2><p className="text-sm text-slate-700 whitespace-pre-line">{event.attendeeInfo}</p></section>}
              {pastImages.length > 1 && <section className="mt-8"><h2 className="text-xl font-bold text-navy-900 mb-4">Event Photographs</h2><div className="grid grid-cols-2 md:grid-cols-3 gap-3">{pastImages.slice(1).map((image, index) => <SafeImage key={`${image}-${index}`} src={image} alt={`${event.title} photograph ${index + 1}`} className="w-full h-40 sm:h-52 object-cover rounded-xl" />)}</div></section>}
            </div>
          </article>
        </div>
      </main>
    );
  }

  // Parse highlights
  let parsedHighlights: string[] = [];
  try {
    parsedHighlights = JSON.parse(event.highlights);
  } catch {
    parsedHighlights = event.highlights ? event.highlights.split('\n') : [];
  }

  const isRegistrationClosed = !event.registrationClosingDate || new Date() > new Date(event.registrationClosingDate);
  const isMemberLoggedIn = currentUser && (currentUser.role === 'MEMBER' || currentUser.role === 'ADMIN');

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-700 hover:text-navy-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Events Calendar
          </Link>
        </div>

        {/* Hero Banner & Title Card */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm mb-8">
          <div className="relative h-64 sm:h-80 w-full bg-slate-900">
            <SafeImage src={event.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80'} alt={event.title} className="w-full h-full object-cover opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/40 to-transparent"></div>

            <div className="absolute bottom-6 left-6 right-6 text-white">
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span className="bg-lime text-navy-900 font-bold text-xs px-2.5 py-1 rounded shadow">
                  {event.registrationFee === 0 ? 'Complimentary' : `₹${event.registrationFee} per person`}
                </span>
                <span className="bg-navy-900/80 text-white font-semibold text-xs px-2.5 py-1 rounded border border-slate-700">
                  Max {event.maxParticipantsPerCompany} Participants / Member Company
                </span>
                {isRegistrationClosed && (
                  <span className="bg-red-500 text-white font-bold text-xs px-2.5 py-1 rounded">
                    Registration Closed
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                {event.title}
              </h1>
            </div>
          </div>

          {/* Quick Info Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 bg-slate-50/70 p-4 border-t border-slate-200 text-xs">
            <div className="p-3">
              <span className="text-slate-500 block mb-0.5 font-medium">Event Date</span>
              <strong className="text-navy-900 text-sm font-bold flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-royal-700 shrink-0" />
                {new Date(event.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </strong>
            </div>

            <div className="p-3">
              <span className="text-slate-500 block mb-0.5 font-medium">Timings</span>
              <strong className="text-navy-900 text-sm font-bold flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-royal-700 shrink-0" />
                {event.startTime} – {event.endTime}
              </strong>
            </div>

            <div className="p-3">
              <span className="text-slate-500 block mb-0.5 font-medium">Venue</span>
              <strong className="text-navy-900 text-xs font-bold flex items-center gap-1.5 truncate">
                <MapPin className="w-4 h-4 text-royal-700 shrink-0" />
                {event.venue}
              </strong>
            </div>

            <div className="p-3">
              <span className="text-slate-500 block mb-0.5 font-medium">Registration Status</span>
              <strong className="text-emerald-700 text-xs font-bold flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                {stats.totalParticipants} / {event.maxCapacity} Booked ({stats.availableCapacity} slots left)
              </strong>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          {/* Left Column: Description & Highlights */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <h2 className="text-xl font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Event Overview
              </h2>
              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line mb-6">
                {event.description}
              </p>

              {parsedHighlights.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 mb-3">
                    Key Workshop Highlights & Agenda
                  </h3>
                  <ul className="space-y-2.5">
                    {parsedHighlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-lime-dark shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
              <h2 className="text-xl font-black text-navy-900 mb-4 pb-2 border-b border-slate-100">
                Organizing Information
              </h2>
              <p className="text-slate-700 text-xs leading-relaxed">
                {event.organizerInfo}
              </p>
              <div className="mt-4 p-3 rounded-lg bg-lightBlue-50 border border-lightBlue-200 text-xs text-royal-900 font-medium">
                Official certificates of attendance and compliance records will be issued to registered participating companies.
              </div>
            </div>
          </div>

          {/* Right Column: Registration Card */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-24">
              <h3 className="text-base font-black text-navy-900 mb-3">
                Member Company Registration
              </h3>

              <div className="space-y-3 mb-6 text-xs text-slate-600">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Registration Fee:</span>
                  <span className="font-bold text-navy-900 font-mono text-sm">
                    {event.registrationFee === 0 ? 'FREE' : `₹${event.registrationFee} / person`}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Company Quota:</span>
                  <span className="font-bold text-navy-900">
                    Max {event.maxParticipantsPerCompany} participants
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Closing Date:</span>
                  <span className="font-semibold text-navy-900">
                    {new Date(event.registrationClosingDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>

              {/* Status and Action Buttons */}
              {userCompanyRegistration ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <p className="font-bold text-emerald-900 text-xs">Your Company is Registered!</p>
                  <p className="text-[11px] text-emerald-700 mt-1">
                    {userCompanyRegistration.participantCount} participant(s) registered for this event.
                  </p>
                </div>
              ) : isRegistrationClosed ? (
                <div className="p-4 rounded-xl bg-slate-100 text-center text-xs text-slate-500 font-semibold">
                  Registration for this event is now closed.
                </div>
              ) : isMemberLoggedIn ? (
                <button
                  onClick={() => {
                    setRegistrationSuccess(null);
                    setRegistrationError('');
                    setRegisterModalOpen(true);
                  }}
                  className="w-full py-3.5 rounded-xl bg-lime hover:bg-lime-light text-navy-900 font-black text-sm transition-colors shadow-lg shadow-lime/20 flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  Register Now
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                    <strong className="block mb-1">Approved Members Only:</strong>
                    Event registration is exclusively reserved for approved HIA member companies. Please sign in to register.
                  </div>
                  <Link
                    href={`/auth?redirect=/events/${event.slug}`}
                    className="w-full py-3 block text-center rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs transition-colors"
                  >
                    Login as HIA Member to Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 7.D: REGISTERED PARTICIPANTS LIST */}
        <section className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-black text-navy-900">Registered Participants</h2>
              <p className="text-xs text-slate-500 mt-1">
                Participating member industries enrolled for this session.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-lightBlue-50 border border-lightBlue-200 text-royal-900">
                <span>{stats.totalCompanies} Companies</span>
                <span>•</span>
                <span>{stats.totalParticipants} Participants</span>
              </div>

              {/* Admin toggle for Participant Names Visibility */}
              {currentUser?.role === 'ADMIN' && (
                <button
                  onClick={toggleParticipantVisibility}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  title="Configure public participant visibility"
                >
                  {event.isParticipantNamesPublic ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-royal-700" />
                      Names Public (Admin Toggle)
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                      Names Masked (Admin Toggle)
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {registeredRows.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center italic">
              No member companies have registered for this event yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 w-16">Sl. No.</th>
                    <th className="py-3 px-4">Company Name</th>
                    <th className="py-3 px-4">Registered Participants</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registeredRows.map((row) => (
                    <tr key={row.registrationId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-500">
                        {row.slNo}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-navy-900">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{row.companyName}</span>
                          {row.membershipNo && (
                            <span className="font-mono text-[10px] text-royal-700 bg-royal-50 px-1.5 py-0.5 rounded font-normal">
                              {row.membershipNo}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {row.participantNames}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              * Private participant telephone numbers, email addresses, and payment tokens are strictly protected under association privacy bylaws.
            </span>
            <span>
              Visibility: {event.isParticipantNamesPublic ? 'Public Names Active' : 'Company & Counts Only'}
            </span>
          </div>
        </section>
      </div>

      {/* REGISTRATION MODAL (Enforcing 2 participants max, single form) */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              onClick={() => setRegisterModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {registrationSuccess ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">Registration Confirmed!</h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto mb-6">
                  {registrationSuccess.message} A confirmation badge and entry token has been linked to your member account.
                </p>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-700 mb-6 font-mono text-left space-y-1">
                  <div><strong>Event:</strong> {event.title}</div>
                  <div><strong>Total Amount:</strong> ₹{registrationSuccess.totalAmount}</div>
                  <div><strong>Status:</strong> Payment Verified (Sandbox Mode)</div>
                </div>
                <button
                  onClick={() => setRegisterModalOpen(false)}
                  className="px-6 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold"
                >
                  Close & View Registrations
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-50 px-2 py-0.5 rounded">
                    Official Member Registration
                  </span>
                  <h3 className="text-xl font-black text-navy-900 mt-1">
                    Register for {event.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Company: <strong className="text-navy-900">{currentUser?.companyName || 'Member Industry'}</strong>
                  </p>
                </div>

                {registrationError && (
                  <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{registrationError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-6">
                  {/* Select number of participants (1 or 2) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Number of Participants (Max {event.maxParticipantsPerCompany} allowed per member company)
                    </label>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setNumParticipants(1)}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                          numParticipants === 1
                            ? 'bg-royal-50 border-royal-700 text-royal-800'
                            : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        1 Participant (₹{event.registrationFee})
                      </button>
                      {event.maxParticipantsPerCompany >= 2 && (
                        <button
                          type="button"
                          onClick={() => setNumParticipants(2)}
                          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                            numParticipants === 2
                              ? 'bg-royal-50 border-royal-700 text-royal-800'
                              : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          2 Participants (₹{event.registrationFee * 2})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Participant 1 Fields */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <h4 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-navy-900 text-white text-[10px] flex items-center justify-center">1</span>
                      Participant 1 Details
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          value={p1Name}
                          onChange={(e) => { setP1Name(e.target.value); validate('p1Name', e.target.value, 'name'); }}
                          onBlur={() => validate('p1Name', p1Name, 'name')}
                          aria-invalid={Boolean(fieldErrors.p1Name)}
                          placeholder="e.g. Rajesh Kumar"
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p1Name ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        <FieldValidationMessage error={fieldErrors.p1Name} valid={validFields.p1Name} />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Designation</label>
                        <input
                          type="text"
                          value={p1Designation}
                          onChange={(e) => setP1Designation(e.target.value)}
                          placeholder="e.g. Safety Officer"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email *</label>
                        <input
                          type="email"
                          required
                          maxLength={254}
                          autoCapitalize="none"
                          spellCheck={false}
                          value={p1Email}
                          onChange={(e) => { setP1Email(e.target.value); validate('p1Email', e.target.value, 'email'); }}
                          onBlur={() => validate('p1Email', p1Email, 'email')}
                          aria-invalid={Boolean(fieldErrors.p1Email)}
                          placeholder="p1@company.com"
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p1Email ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        <FieldValidationMessage error={fieldErrors.p1Email} valid={validFields.p1Email} />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile Phone *</label>
                        <input
                          type="tel"
                          required
                          inputMode="numeric"
                          minLength={10}
                          maxLength={16}
                          value={p1Phone}
                          onChange={(e) => { setP1Phone(e.target.value); validate('p1Phone', e.target.value, 'mobile'); }}
                          onBlur={() => validate('p1Phone', p1Phone, 'mobile')}
                          aria-invalid={Boolean(fieldErrors.p1Phone)}
                          placeholder="+91 98450 00000"
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p1Phone ? 'border-red-500' : 'border-slate-300'}`}
                        />
                        <FieldValidationMessage error={fieldErrors.p1Phone} valid={validFields.p1Phone} />
                      </div>
                    </div>
                  </div>

                  {/* Participant 2 Fields (if selected) */}
                  {numParticipants === 2 && (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                      <h4 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-navy-900 text-white text-[10px] flex items-center justify-center">2</span>
                        Participant 2 Details
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name *</label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={120}
                            value={p2Name}
                            onChange={(e) => { setP2Name(e.target.value); validate('p2Name', e.target.value, 'name'); }}
                            onBlur={() => validate('p2Name', p2Name, 'name')}
                            aria-invalid={Boolean(fieldErrors.p2Name)}
                            placeholder="e.g. Suresh R."
                            className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p2Name ? 'border-red-500' : 'border-slate-300'}`}
                          />
                          <FieldValidationMessage error={fieldErrors.p2Name} valid={validFields.p2Name} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Designation</label>
                          <input
                            type="text"
                            value={p2Designation}
                            onChange={(e) => setP2Designation(e.target.value)}
                            placeholder="e.g. Production Head"
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email *</label>
                          <input
                            type="email"
                            required
                            maxLength={254}
                            autoCapitalize="none"
                            spellCheck={false}
                            value={p2Email}
                            onChange={(e) => { setP2Email(e.target.value); validate('p2Email', e.target.value, 'email'); }}
                            onBlur={() => validate('p2Email', p2Email, 'email')}
                            aria-invalid={Boolean(fieldErrors.p2Email)}
                            placeholder="p2@company.com"
                            className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p2Email ? 'border-red-500' : 'border-slate-300'}`}
                          />
                          <FieldValidationMessage error={fieldErrors.p2Email} valid={validFields.p2Email} />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile Phone *</label>
                          <input
                            type="tel"
                            required
                            inputMode="numeric"
                            minLength={10}
                            maxLength={16}
                            value={p2Phone}
                            onChange={(e) => { setP2Phone(e.target.value); validate('p2Phone', e.target.value, 'mobile'); }}
                            onBlur={() => validate('p2Phone', p2Phone, 'mobile')}
                            aria-invalid={Boolean(fieldErrors.p2Phone)}
                            placeholder="+91 98450 00000"
                            className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.p2Phone ? 'border-red-500' : 'border-slate-300'}`}
                          />
                          <FieldValidationMessage error={fieldErrors.p2Phone} valid={validFields.p2Phone} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary & Submit */}
                  <div className="pt-2 border-t border-slate-200">
                    <div className="flex justify-between items-center text-xs mb-4">
                      <span className="text-slate-600">Total Registration Payable:</span>
                      <strong className="text-base font-black text-navy-900 font-mono">
                        ₹{event.registrationFee * numParticipants}
                      </strong>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setRegisterModalOpen(false)}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={registering}
                        className="px-6 py-2.5 bg-lime hover:bg-lime-light text-navy-900 font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-2"
                      >
                        {registering ? 'Processing...' : 'Confirm Registration & Pay'}
                        <CreditCard className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
