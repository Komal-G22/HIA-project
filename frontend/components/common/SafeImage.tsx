'use client';

import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

/** Image that replaces a failed URL with an accessible, dimension-preserving placeholder. */
export default function SafeImage({
  src,
  alt,
  className = '',
  fallbackClassName = '',
  'data-no-translate': noTranslate,
  loading = 'lazy',
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  'data-no-translate'?: string;
  loading?: 'eager' | 'lazy';
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className} ${fallbackClassName}`}
        role="img"
        aria-label={`${alt} unavailable`}
        data-no-translate={noTranslate}
      >
        <ImageOff className="h-8 w-8 shrink-0" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      data-no-translate={noTranslate}
      loading={loading}
      onError={() => setFailedSrc(src)}
    />
  );
}
