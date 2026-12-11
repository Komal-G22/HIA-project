import React from 'react';
import Badge from '../common/Badge';
import SafeImage from '../common/SafeImage';

export interface IndustrialGalleryImage {
  src: string;
  caption: string;
  phase?: string;
}

export const IndustrialGallery: React.FC<{ images?: IndustrialGalleryImage[] }> = ({ images = [] }) => {
  if (images.length === 0) return null;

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
                <SafeImage
                  src={item.src}
                  alt={item.caption}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
