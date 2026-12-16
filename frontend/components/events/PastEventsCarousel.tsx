'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import SafeImage from '@/frontend/components/common/SafeImage';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

type PastEvent = {
  id: string;
  title: string;
  slug: string;
  bannerImage: string | null;
  gallery: string[];
  description: string;
  date: Date;
  venue: string | null;
};

export default function PastEventsCarousel({
  events,
  locale,
  translations,
  labels,
}: {
  events: PastEvent[];
  locale: string;
  translations: Record<string, string>;
  labels: {
    viewFullEventDetails: string;
  };
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [isAtEnd, setIsAtEnd] = useState(false);

  if (events.length === 0) return null;

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>('[data-past-event-card]');
    const distance = card ? card.getBoundingClientRect().width + 24 : 320;
    track.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  const showControls = events.length > 1;
  const translated = (key: string, original: string) =>
    translations[key] || original;

  return (
    <div>
      {showControls && (
        <div className="flex justify-end gap-2 mb-4">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={scrollPosition <= 2}
            aria-label="Previous past events"
            className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 shadow-sm hover:border-royal-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={isAtEnd}
            aria-label="Next past events"
            className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 shadow-sm hover:border-royal-700"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      <div
        ref={trackRef}
        role="region"
        aria-label="Past events"
        tabIndex={showControls ? 0 : -1}
        onScroll={(event) => {
          const track = event.currentTarget;
          setScrollPosition(track.scrollLeft);
          setIsAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);
        }}
        onKeyDown={(event) => {
          if (!showControls) return;
          if (event.key === 'ArrowLeft') scrollByCard(-1);
          if (event.key === 'ArrowRight') scrollByCard(1);
        }}
        className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 scrollbar-thin scrollbar-thumb-slate-300"
      >
        {events.map((event) => {
          const image = event.bannerImage || event.gallery?.[0] || null;
          return (
            <article
              key={event.id}
              data-past-event-card
              className={`shrink-0 snap-start bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col card-hover-effect ${
                showControls ? 'w-[85%] sm:w-[calc((100%-24px)/2)] lg:w-[calc((100%-48px)/3)]' : 'w-full max-w-md'
              }`}
            >
              {image ? (
                <div className="relative h-48 bg-slate-200">
                  <SafeImage
                    src={image}
                    alt={translated(`event:${event.id}:title`, event.title)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-48 bg-slate-100" aria-hidden="true" />
              )}

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-2">
                  <Calendar className="w-3.5 h-3.5 text-royal-700" />
                  <span>
                    {new Date(event.date).toLocaleDateString(
                      locale === 'kn' ? 'kn-IN' : 'en-IN',
                      { day: 'numeric', month: 'long', year: 'numeric' }
                    )}
                  </span>
                </div>
                {event.venue && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{event.venue}</span>
                  </div>
                )}
                <h3 className="text-lg font-bold text-navy-900 mb-2 leading-snug line-clamp-2">
                  {translated(`event:${event.id}:title`, event.title)}
                </h3>
                {event.description && (
                  <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                    {translated(`event:${event.id}:description`, event.description)}
                  </p>
                )}
                <Link
                  href={`/events/${event.slug}`}
                  className="mt-auto inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-bold rounded-lg bg-navy-900 hover:bg-royal-900 text-white transition-colors"
                >
                  {labels.viewFullEventDetails}
                  <ArrowRight className="w-4 h-4 text-lime" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
