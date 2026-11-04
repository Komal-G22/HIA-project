import React from 'react';
import Image from 'next/image';
import Badge from '../common/Badge';

export const IndustrialGallery: React.FC = () => {
  const images = [
    {
      src: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=800',
      caption: 'Automated Precision Machining Hub',
      phase: 'Phase 1',
    },
    {
      src: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&q=80&w=800',
      caption: 'Heavy Engineering & Fabrication',
      phase: 'Phase 2',
    },
    {
      src: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=800',
      caption: 'Automotive Components Manufacturing',
      phase: 'Phase 1',
    },
    {
      src: 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&q=80&w=800',
      caption: 'Modern Logistics & Warehousing Hub',
      phase: 'Phase 3',
    },
  ];

  return (
    <div className="py-16 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="outline" className="mb-2">
            Industrial Infrastructure
          </Badge>
          <h2 className="text-3xl font-black text-navy-900 tracking-tight">
            Harohalli Industrial Area Gallery
          </h2>
          <p className="text-slate-600 mt-2">
            A glimpse into the manufacturing capabilities, heavy machinery, and clean industrial zones in Harohalli.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {images.map((item, idx) => (
            <div
              key={idx}
              className="relative group rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white"
            >
              <div className="aspect-[4/3] relative overflow-hidden bg-slate-100">
                <Image
                  src={item.src}
                  alt={item.caption}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-4 bg-white">
                <span className="text-[10px] font-bold text-royal-700 uppercase tracking-wider block">
                  {item.phase}
                </span>
                <h4 className="text-sm font-bold text-navy-900 mt-0.5 truncate">
                  {item.caption}
                </h4>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default IndustrialGallery;
