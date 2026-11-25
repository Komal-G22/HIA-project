'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Ticket,
  ArrowRight,
} from 'lucide-react';

export default function MemberEventsPage() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMemberRegistrations();
  }, []);

  const fetchMemberRegistrations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/me');
      const auth = await res.json();
      if (auth.user?.companyId) {
        const evRes = await fetch(`/api/events`);
        const evData = await evRes.json();
        // Filter events that have this company registered
        const myEvents: any[] = [];
        if (evData.events) {
          evData.events.forEach((evt: any) => {
            const reg = evt.registrations?.find((r: any) => r.company?.id === auth.user.companyId);
            if (reg) {
              myEvents.push({
                event: evt,
                registration: reg,
              });
            }
          });
        }
        setRegistrations(myEvents);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 leading-tight">
            Company Event Registrations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            View verified conference passes, registered participants, and entry tokens for upcoming workshops.
          </p>
        </div>
        <Link
          href="/events"
          className="px-5 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold hover:bg-royal-900 transition-colors shrink-0"
        >
          Browse All Events
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading registrations...</p>
        </div>
      ) : registrations.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy-900 mb-1">No Active Registrations</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
            Your company has not registered for any upcoming conferences or workshops.
          </p>
          <Link
            href="/events"
            className="px-4 py-2 bg-royal-700 text-white rounded-lg text-xs font-bold"
          >
            Explore Events & Workshops
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {registrations.map(({ event, registration }) => (
            <div
              key={registration.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                    Registration Confirmed
                  </span>
                  <h3 className="text-xl font-bold text-navy-900 mt-1">{event.title}</h3>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-royal-800 bg-royal-50 px-2.5 py-1 rounded border border-royal-200">
                    Reg ID: {registration.id.slice(-8).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-royal-700 shrink-0" />
                  <span>
                    <strong>Date:</strong> {new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-royal-700 shrink-0" />
                  <span>
                    <strong>Time:</strong> {event.startTime} – {event.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-royal-700 shrink-0" />
                  <span className="truncate">
                    <strong>Venue:</strong> {event.venue}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                  Registered Participants ({registration.participants?.length || 0})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {registration.participants?.map((p: any, idx: number) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl border border-slate-200 bg-white flex items-center gap-3 text-xs"
                    >
                      <div className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </div>
                      <div>
                        <strong className="block text-navy-900">{p.fullName}</strong>
                        <span className="text-[11px] text-slate-500">{p.designation || 'Participant'} • {p.phone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center text-xs text-slate-500 border-t border-slate-100">
                <span>Total Fee: ₹{registration.totalAmount} (Payment Verified)</span>
                <Link
                  href={`/events/${event.slug}`}
                  className="text-royal-700 font-bold hover:underline flex items-center gap-1"
                >
                  View Event Page <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
