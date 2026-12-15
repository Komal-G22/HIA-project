'use client';

import React from 'react';
import ProfilePhoto from './ProfilePhoto';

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
  return <ProfilePhoto src={src} name={name} size={size} className={className} fallback="initials" />;
}
