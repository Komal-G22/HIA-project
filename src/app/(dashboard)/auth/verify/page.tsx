'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function VerifyContent() {
  const token = useSearchParams().get('token') || '';
  const router = useRouter();
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setError('This verification link is missing its token.');
      return;
    }

    fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to verify this email.');
        router.replace(`/auth/password-setup?token=${encodeURIComponent(data.setupToken)}`);
      })
      .catch((requestError) => setError(requestError.message || 'Unable to verify this email.'));
  }, [router, token]);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <section className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xl">
        {error ? (
          <>
            <h1 className="text-xl font-black text-navy-900">Email verification failed</h1>
            <p className="text-xs text-red-700 mt-3">{error}</p>
            <p className="text-xs text-slate-500 mt-3">The link may have expired or already been used. Sign in to request another verification email.</p>
            <a href="/auth" className="inline-block mt-5 px-5 py-2.5 bg-navy-900 text-white rounded-lg text-xs font-bold">Go to sign in</a>
          </>
        ) : (
          <>
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-4" />
            <h1 className="text-xl font-black text-navy-900">Verifying your email</h1>
            <p className="text-xs text-slate-500 mt-2">Please wait while we validate your secure link.</p>
          </>
        )}
      </section>
    </main>
  );
}

export default function VerifyPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><VerifyContent /></Suspense>;
}
