import React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Users } from 'lucide-react';
import Button from '../common/Button';

export interface HeroBannerProps {
  title?: string;
  subtitle?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  title = 'Building a Stronger Harohalli Industrial Community',
  subtitle = 'Official association representing 450+ modern manufacturing enterprises, heavy engineering hubs, and high-tech industries in KIADB Harohalli Industrial Area, Ramanagara District, Karnataka.',
}) => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-royal-900 text-white py-20 lg:py-28 px-4 sm:px-6 lg:px-8 border-b-4 border-lime">
      {/* Background Overlay */}
      <div
        className="absolute inset-0 opacity-15 bg-cover bg-center mix-blend-overlay"
        style={{
          backgroundImage:
            'url("https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=2000")',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-transparent to-transparent opacity-80" />

      <div className="relative max-w-7xl mx-auto">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lime/20 border border-lime/30 text-lime text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>KIADB Harohalli Phases 1, 2 & 3</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            {title}
          </h1>

          <p className="text-lg sm:text-xl text-slate-200 leading-relaxed max-w-2xl">
            {subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <Link href="/members">
              <Button variant="accent" size="lg">
                <Users className="w-5 h-5 mr-2" />
                Explore Members
              </Button>
            </Link>

            <Link href="/about">
              <Button
                variant="outline"
                size="lg"
                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
              >
                Learn About HIA
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
