import React from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/shared/utils';
import Button from '../common/Button';
import Badge from '../common/Badge';

export interface EventPreviewItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: string | Date;
  venue: string;
  registrationFee: number;
  maxParticipantsPerCompany: number;
}

export interface UpcomingEventsPreviewProps {
  events: EventPreviewItem[];
}

export const UpcomingEventsPreview: React.FC<UpcomingEventsPreviewProps> = ({ events }) => {
  return (
    <div className="py-16 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <Badge variant="info" className="mb-2">
              Conclaves & Training
            </Badge>
            <h2 className="text-3xl font-black text-navy-900 tracking-tight">
              Upcoming Industrial Conclaves & Workshops
            </h2>
            <p className="text-slate-600 mt-2">
              Statutory safety programs, technical seminars, and business networking sessions.
            </p>
          </div>
          <Link href="/events">
            <Button variant="outline" size="sm">
              All Events & Calendar
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <div
              key={event.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-royal-700">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-royal-600" />
                    {formatDate(event.date)}
                  </span>
                  <Badge variant="success">
                    {event.registrationFee > 0
                      ? `${formatCurrency(event.registrationFee)} / person`
                      : 'Complimentary'}
                  </Badge>
                </div>

                <h3 className="text-lg font-bold text-navy-900 leading-snug">
                  {event.title}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {event.description}
                </p>

                <div className="space-y-1 pt-2 text-xs text-slate-500 border-t border-slate-100">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{event.venue}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-navy-900 font-medium">
                    <Users className="w-3.5 h-3.5 text-royal-600 shrink-0" />
                    Max {event.maxParticipantsPerCompany} delegates per member enterprise
                  </p>
                </div>
              </div>

              <div className="pt-6">
                <Link href={`/events/${event.slug || event.id}`} className="block">
                  <Button variant="primary" size="md" className="w-full">
                    View Workshop Details
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UpcomingEventsPreview;
