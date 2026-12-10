'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Loader2, MailCheck } from 'lucide-react';

export default function FirstLoginPage() {
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/auth/first-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send your login details.');
      setSentTo(email.trim());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const inputClass =
    'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-royal-700';

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        {sentTo ? (
          <div className="space-y-4 text-center">
            <MailCheck className="mx-auto h-12 w-12 text-green-600" />
            <h1 className="text-xl font-bold text-navy-900">Check your email</h1>
            <p className="text-sm text-slate-600">
              We sent your username and a temporary password to <strong>{sentTo}</strong>. It can take a minute
              to arrive. Check your spam folder too.
            </p>
            <p className="text-sm text-slate-600">
              Sign in with them, and you will be asked to choose your own password.
            </p>
            <Link
              href="/auth"
              className="block w-full rounded-xl bg-royal-700 py-3 text-sm font-bold text-white hover:bg-royal-800"
            >
              Go to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-lime/20 p-2.5 text-navy-900">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-navy-900">First-time member login</h1>
                <p className="text-xs text-slate-500">For HIA members signing in for the first time</p>
              </div>
            </div>
            <p className="text-sm text-slate-600">
              Enter your HIA member code and your email address. We will email you your username and a
              temporary password.
            </p>
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700">HIA member code</span>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. HIA01"
                autoCapitalize="characters"
                maxLength={12}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700">Your email address</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                maxLength={254}
                className={inputClass}
              />
            </label>
            <button
              type="submit"
              disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-royal-700 py-3 text-sm font-bold text-white hover:bg-royal-800 disabled:opacity-60"
            >
              {sending && <Loader2 className="h-4 w-4 animate-spin" />}
              Email me my login details
            </button>
            <p className="text-center text-xs text-slate-500">
              Already have a password?{' '}
              <Link href="/auth" className="font-bold text-royal-700 hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
