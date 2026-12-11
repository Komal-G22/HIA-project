'use client';

import React, { useState } from 'react';
import { UserRound } from 'lucide-react';

export function Avatar({
  src,
  name,
  size = 'md',
  className = '',
}: {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageFailed = Boolean(src && failedSrc === src);
  const sizes = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-28 h-28',
  };

  const initials = (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={`${sizes[size]} rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center shrink-0 ${className}`}
      title={name || 'Profile'}
    >
      {src && !imageFailed ? (
        <img
          src={src}
          alt={name ? `${name} profile picture` : 'Profile picture'}
          className="h-full w-full object-contain p-1"
          onError={() => setFailedSrc(src || '')}
        />
      ) : initials ? (
        <span className="text-sm font-black text-navy-900">{initials}</span>
      ) : (
        <UserRound className="w-1/2 h-1/2 text-slate-400" />
      )}
    </div>
  );
}
