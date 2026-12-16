'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PasswordTokenForm from '@/frontend/components/auth/PasswordTokenForm';

function ResetPasswordContent() {
  const token = useSearchParams().get('token') || '';
  return (
    <PasswordTokenForm
      token={token}
      endpoint="/api/auth/reset-password"
      validateEndpoint="/api/auth/reset-password/validate"
      heading="Reset your HIA password"
      description="Choose a new secure password for your HIA portal account."
    />
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><ResetPasswordContent /></Suspense>;
}
