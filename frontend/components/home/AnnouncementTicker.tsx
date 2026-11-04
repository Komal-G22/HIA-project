import React from 'react';
import Link from 'next/link';
import { Bell, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/shared/utils';

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: string;
  publishedAt: string | Date;
}

export interface AnnouncementTickerProps {
  announcements: AnnouncementItem[];
}

export const AnnouncementTicker: React.FC<AnnouncementTickerProps> = ({
  announcements,
}) => {
  if (!announcements || announcements.length === 0) return null;

  return (
    <div className="bg-lightBlue-50 border-b border-blue-200 py-3.5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2 shrink-0">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
          <span className="font-extrabold text-navy-900 uppercase tracking-wider flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-royal-700" />
            HIA Live Notices:
          </span>
        </div>

        <div className="flex-1 overflow-hidden truncate">
          <p className="text-slate-700 truncate">
            <strong className="text-navy-900">{announcements[0].title}</strong> — {announcements[0].content}
          </p>
        </div>

        <Link
          href="/resources"
          className="text-royal-700 font-bold hover:text-royal-800 flex items-center gap-1 shrink-0 transition-colors"
        >
          View Circulars
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default AnnouncementTicker;
