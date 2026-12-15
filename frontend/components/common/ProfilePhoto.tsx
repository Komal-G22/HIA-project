'use client';

import React, { useState } from 'react';
import { UserRound } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-28 w-28',
  card: 'h-24 w-24',
  preview: 'h-20 w-20',
} as const;

/** Circular person photo with a face-forward crop and a safe unavailable state. */
export default function ProfilePhoto({
  src,
  name,
  size = 'md',
  className = '',
  fallback = 'icon',
  objectPosition = '50% 32%',
}: {
  src?: string | null;
  name?: string | null;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  fallback?: 'icon' | 'initials';
  /** CSS object-position for adjusting portrait framing without altering the source URL. */
  objectPosition?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const photoUrl = typeof src === 'string' ? src.trim() : '';
  const initials = (name || '').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  const unavailable = !photoUrl || failedSrc === photoUrl;

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 ${className}`}
      style={{ aspectRatio: '1 / 1', clipPath: 'circle(50%)' }}
      title={name || 'Profile'}
    >
      {!unavailable ? (
        <img
          src={photoUrl}
          alt={`${name || 'Profile'} profile picture`}
          className="absolute inset-0 block h-full w-full max-h-none max-w-none rounded-full object-cover"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition, clipPath: 'circle(50%)' }}
          onError={() => setFailedSrc(photoUrl)}
        />
      ) : fallback === 'initials' && initials ? (
        <span className="text-sm font-black text-navy-900" aria-hidden="true">{initials}</span>
      ) : (
        <UserRound className="h-1/2 w-1/2 text-slate-400" aria-label={`${name || 'Profile'} photo unavailable`} />
      )}
    </div>
  );
}
