'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import { getInitialCalendarMonth, getKolkataToday } from '@/lib/events/calendar';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  Users,
  CheckCircle,
  Tag,
  ArrowRight,
} from 'lucide-react';

interface EventItem {
  id: string;
  title: string;
  slug: string;
  bannerImage: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  registrationFee: number;
  registrationClosingDate: string;
  maxCapacity: number;
  maxParticipantsPerCompany: number;
  status: string;
  isPublicVisible?: boolean;
  eventType?: 'UPCOMING' | 'PAST';
  gallery?: string[];
  registrations: any[];
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Calendar State
  const [currentMonthDate, setCurrentMonthDate] = useState(() => getInitialCalendarMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const today = getKolkataToday();

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const params = new URLSearchParams({ filter: activeTab, search });
        const res = await fetch(`/api/events?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load events.');
        setEvents(data.events || []);
      } catch (err) {
        console.error(err);
        setEvents([]);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [activeTab, search]);
  // Calendar calculations
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const nextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Helper to find events on a given day in the calendar
  const getEventsForDay = (day: number) => {
    return events.filter((e) => {
      if (e.isPublicVisible === false) return false;
      const ed = new Date(e.date);
      return (
        ed.getFullYear() === year &&
        ed.getMonth() === month &&
        ed.getDate() === day
      );
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Hero Banner */}
      <section className="bg-navy-900 text-white py-14 border-b-4 border-lime">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 text-lime text-xs font-bold uppercase tracking-wider mb-4 border border-slate-700">
              Conferences, Workshops & Regulatory Briefings
            </span>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight mb-3">
              HIA Events & Conclaves
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Participate in industrial safety workshops, statutory compliance clinics, technology conclaves,
              and executive summits organized for the Harohalli industrial community.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Navigation Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          {/* Tab Buttons */}
          <div className="flex bg-white rounded-xl p-1.5 border border-slate-200 shadow-sm">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'upcoming'
                  ? 'bg-navy-900 text-white shadow'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Upcoming Events
            </button>
            <button
              onClick={() => setActiveTab('past')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'past'
                  ? 'bg-navy-900 text-white shadow'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Past Events
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'all'
                  ? 'bg-navy-900 text-white shadow'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              All Events
            </button>
          </div>

          {/* Search Bar */}
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Search events by title or venue..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700 bg-white"
            />
          </div>
        </div>

        {/* Layout: Main Events List (Left) + Monthly Event Calendar (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Events List */}
          <div className="lg:col-span-8 space-y-6">
            {loading ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
                <p className="text-xs font-semibold text-slate-600">Loading events...</p>
              </div>
            ) : loadError ? (
              <div role="alert" className="text-center py-16 bg-white rounded-2xl border border-amber-200 p-8">
                <CalendarIcon className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-navy-900 mb-1">Events are temporarily unavailable</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  We could not load events right now. Please try again later.
                </p>
              </div>
            ) : events.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
                <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-navy-900 mb-1">{activeTab === 'past' ? 'No Past Events Published Yet' : 'Events Coming Soon'}</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {activeTab === 'past' ? 'Past event reports and photographs will appear here when published.' : 'Our upcoming events will be announced here. Please check back soon.'}
                </p>
              </div>
            ) : (
              events.map((evt) => {
                const totalParticipants = (evt.registrations || []).reduce(
                  (sum, r) => sum + (r.participants?.length || 0),
                  0
                );
                const isUpcoming = new Date(evt.date) >= new Date();

                if (evt.eventType === 'PAST') return (
                  <article key={evt.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col sm:flex-row card-hover-effect">
                    <div className="sm:w-5/12 h-52 sm:h-auto relative bg-slate-200 shrink-0">
                      <SafeImage src={evt.bannerImage || (evt.gallery?.[0] ?? 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80')} alt={evt.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-6 sm:w-7/12 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-royal-800 mb-2"><CalendarIcon className="w-3.5 h-3.5" />{new Date(evt.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                        <h3 className="text-xl font-bold text-navy-900 mb-2 leading-snug">{evt.title}</h3>
                        {evt.venue && <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3"><MapPin className="w-3.5 h-3.5 text-slate-400" /><span>{evt.venue}</span></div>}
                        {evt.description && <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">{evt.description}</p>}
                      </div>
                      <div className="pt-4 border-t border-slate-100 flex justify-end"><Link href={`/events/${evt.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs shadow">View Details <ArrowRight className="w-3.5 h-3.5 text-lime" /></Link></div>
                    </div>
                  </article>
                );

                return (
                  <div
                    key={evt.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col md:flex-row card-hover-effect"
                  >
                    {/* Banner Image */}
                    <div className="md:w-5/12 h-52 md:h-auto relative bg-slate-200 shrink-0">
                      <SafeImage src={evt.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80'} alt={evt.title} className="w-full h-full object-cover" />
                      <div className="absolute top-3 left-3 bg-navy-900/90 text-white font-bold text-xs px-2.5 py-1 rounded shadow flex items-center gap-1.5">
                        <Tag className="w-3 h-3 text-lime" />
                        {evt.registrationFee === 0 ? 'Complimentary' : `₹${evt.registrationFee} / person`}
                      </div>
                    </div>

                    {/* Event Content */}
                    <div className="p-6 md:w-7/12 flex flex-col justify-between">
                      <div>
                        {/* Date and Time badge */}
                        <div className="flex items-center gap-2 text-xs font-bold text-royal-800 mb-2">
                          <CalendarIcon className="w-3.5 h-3.5 text-royal-700" />
                          <span>
                            {new Date(evt.date).toLocaleDateString('en-IN', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span>•</span>
                          <Clock className="w-3.5 h-3.5 text-royal-700" />
                          <span>
                            {evt.startTime} – {evt.endTime}
                          </span>
                        </div>

                        <h3 className="text-xl font-bold text-navy-900 mb-2 leading-snug">
                          {evt.title}
                        </h3>

                        <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                          {evt.description}
                        </p>

                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{evt.venue}</span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                        <div className="text-xs text-slate-500">
                          <span className="font-semibold text-navy-900">{totalParticipants}</span> / {evt.maxCapacity} Seats Booked
                        </div>

                        <Link
                          href={`/events/${evt.slug}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs transition-colors shadow"
                        >
                          View Details & Register <ArrowRight className="w-3.5 h-3.5 text-lime" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Monthly Event Calendar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-navy-900 text-sm">
                  {monthNames[month]} {year}
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    onClick={prevMonth}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600"
                    title="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextMonth}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600"
                    title="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase mb-2">
                <span>Su</span>
                <span>Mo</span>
                <span>Tu</span>
                <span>We</span>
                <span>Th</span>
                <span>Fr</span>
                <span>Sa</span>
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {/* Empty slots before first day of month */}
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-9"></div>
                ))}

                {/* Day numbers */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dayEvents = getEventsForDay(dayNum);
                  const hasEvents = dayEvents.length > 0;
                  const isToday =
                    year === today.year &&
                    month === today.month &&
                    dayNum === today.day;
                  const isSelected = selectedDay === dayNum;

                  return (
                    <button
                      key={`day-${dayNum}`}
                      type="button"
                      onClick={() => setSelectedDay(dayNum)}
                      aria-current={isToday ? 'date' : undefined}
                      aria-selected={isSelected}
                      aria-label={`${monthNames[month]} ${dayNum}, ${year}${hasEvents ? `, ${dayEvents.length} published event${dayEvents.length === 1 ? '' : 's'}` : ''}${isToday ? ', today' : ''}`}
                      className={`relative h-9 flex flex-col items-center justify-center rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-700 ${
                        hasEvents
                          ? 'bg-royal-700 text-white font-bold shadow-sm hover:bg-royal-800'
                          : 'text-slate-700 hover:bg-slate-100'
                      } ${isToday ? 'ring-2 ring-inset ring-emerald-500' : ''} ${
                        isSelected && !isToday ? 'ring-2 ring-inset ring-navy-900' : ''
                      }`}
                      title={
                        hasEvents
                          ? dayEvents.map((e) => e.title).join(', ')
                          : undefined
                      }
                    >
                      <span>{dayNum}</span>
                      {hasEvents && (
                        <span className="w-1.5 h-1.5 bg-lime rounded-full mt-0.5"></span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded bg-royal-700"></span>
                  <span>Blue: Published event</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full ring-2 ring-emerald-500"></span>
                  <span>Green circle: Today</span>
                </span>
              </div>
            </div>

            {/* Quick Helper Box */}
            <div className="bg-lightBlue-50 border border-lightBlue-200 rounded-2xl p-6">
              <h4 className="font-bold text-navy-900 text-sm mb-2">Registration Policy</h4>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                Events are exclusively open to verified, approved HIA member industries.
                Member companies may register authorized representatives directly through their company portal login.
              </p>
              <Link
                href="/join"
                className="text-xs font-bold text-royal-700 hover:underline flex items-center gap-1"
              >
                Apply for company membership <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
