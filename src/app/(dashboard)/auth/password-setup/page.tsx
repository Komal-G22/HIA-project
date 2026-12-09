'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PasswordTokenForm from '@/frontend/components/auth/PasswordTokenForm';

function PasswordSetupContent() {
  const token = useSearchParams().get('token') || '';
  return (
    <PasswordTokenForm
      token={token}
      endpoint="/api/auth/password-setup"
      heading="Create your HIA password"
      description="Your email is verified. Set a secure password to complete account setup."
    />
  );
}

export default function PasswordSetupPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><PasswordSetupContent /></Suspense>;
}
