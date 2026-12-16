'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import {
  getPasswordPolicyError,
  getPasswordRequirements,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@/lib/shared/passwordPolicy';

export default function PasswordTokenForm({
  token,
  endpoint,
  validateEndpoint,
  heading,
  description,
}: {
  token: string;
  endpoint: string;
  validateEndpoint?: string;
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
  const [tokenStatus, setTokenStatus] = useState<'checking' | 'valid' | 'invalid' | 'error'>(
    validateEndpoint ? 'checking' : 'valid'
  );
  const [verificationAttempt, setVerificationAttempt] = useState(0);

  const passwordRequirements = getPasswordRequirements(password);
  const strength = passwordRequirements.filter((rule) => rule.met).length;

  useEffect(() => {
    if (!validateEndpoint) return;
    if (!token) {
      setTokenStatus('invalid');
      return;
    }

    const controller = new AbortController();
    setTokenStatus('checking');
    fetch(validateEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to verify this reset link.');
      setTokenStatus(data.valid ? 'valid' : 'invalid');
    }).catch(() => {
      if (!controller.signal.aborted) setTokenStatus('error');
    });

    return () => controller.abort();
  }, [token, validateEndpoint, verificationAttempt]);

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
    const passwordError = getPasswordPolicyError(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (validateEndpoint && tokenStatus !== 'valid') {
      setError('Verify your reset link before choosing a new password.');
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
      if (data.code === 'INVALID_RESET_TOKEN') {
        setTokenStatus('invalid');
        setError('');
        return;
      }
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
        {validateEndpoint && tokenStatus !== 'valid' && !success ? (
          <div className="mt-6 space-y-4">
            <p role="status" className={`p-3 rounded-xl border text-sm ${tokenStatus === 'checking' ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
              {tokenStatus === 'checking'
                ? 'Checking your password reset link…'
                : tokenStatus === 'error'
                  ? 'We could not verify this reset link right now. You can try again or request a fresh link.'
                  : 'This password reset link is invalid, expired, or already used.'}
            </p>
            {tokenStatus === 'error' && (
              <button type="button" onClick={() => setVerificationAttempt((attempt) => attempt + 1)} className="w-full py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700">
                Try again
              </button>
            )}
            <Link href="/auth?forgotPassword=1" className="block w-full text-center px-5 py-3 bg-navy-900 text-white rounded-lg text-sm font-bold">
              Request a New Reset Link
            </Link>
          </div>
        ) : success ? (
          <div className="mt-5 space-y-4">
            <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{success}</p>
            <Link href="/auth" className="inline-block px-5 py-2.5 bg-navy-900 text-white rounded-lg text-xs font-bold">Continue to sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 mt-6 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">New password</label>
              <div className="relative">
                <input type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} autoComplete="new-password" className="w-full px-3 py-2.5 pr-11 border border-slate-300 rounded-lg" />
                <button type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-slate-500">
                  {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Use at least 10 characters, including uppercase, lowercase, a number, and a special character.</p>
              <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full transition-all ${strength < 3 ? 'bg-red-500' : strength < 5 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${strength * 20}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">Password strength: {strength < 3 ? 'Needs improvement' : strength < 5 ? 'Good' : 'Strong'}</p>
              <ul className="mt-2 grid grid-cols-1 gap-1 text-[10px] sm:grid-cols-2" aria-label="Password requirements">
                {passwordRequirements.map((rule) => (
                  <li key={rule.key} className={rule.met ? 'text-emerald-700' : 'text-slate-500'}>
                    {rule.met ? '✓' : '•'} {rule.label}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Confirm password</label>
              <div className="relative">
                <input
                  type={confirmVisible ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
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
            <button type="submit" disabled={busy || (validateEndpoint ? tokenStatus !== 'valid' : false)} className="w-full py-3 bg-navy-900 text-white rounded-xl font-bold disabled:opacity-50">
              {busy ? 'Saving password...' : 'Save password'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
