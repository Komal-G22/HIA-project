'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordTokenForm({
  token,
  endpoint,
  heading,
  description,
}: {
  token: string;
  endpoint: string;
  heading: string;
  description: string;
}) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const strength = [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This link is missing its security token. Request a new link.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save the password.');
      setSuccess(data.message || 'Password saved.');
    } catch (requestError: any) {
      setError(requestError.message || 'Unable to save the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
        <h1 className="text-2xl font-black text-navy-900">{heading}</h1>
        <p className="text-xs text-slate-500 mt-2">{description}</p>
        {error && <div className="mt-5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
        {success ? (
          <div className="mt-5 space-y-4">
            <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{success}</p>
            <Link href="/auth" className="inline-block px-5 py-2.5 bg-navy-900 text-white rounded-lg text-xs font-bold">Continue to sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 mt-6 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">New password</label>
              <div className="relative">
                <input type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={128} autoComplete="new-password" className="w-full px-3 py-2.5 pr-11 border border-slate-300 rounded-lg" />
                <button type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-slate-500">
                  {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Use at least 12 characters, including uppercase, lowercase and a number.</p>
              <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full transition-all ${strength < 2 ? 'bg-red-500' : strength < 4 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${strength * 25}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">Password strength: {strength < 2 ? 'Needs improvement' : strength < 4 ? 'Good' : 'Strong'}</p>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Confirm password</label>
              <div className="relative">
                <input
                  type={confirmVisible ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  className="w-full px-3 py-2.5 pr-11 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setConfirmVisible((current) => !current)}
                  aria-label={confirmVisible ? 'Hide password' : 'Show password'}
                  title={confirmVisible ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                >
                  {confirmVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full py-3 bg-navy-900 text-white rounded-xl font-bold disabled:opacity-50">
              {busy ? 'Saving password...' : 'Save password'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
