'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';

export default function RegisterPage() {
  const { errors: fieldErrors, validFields, validate, validateAll } = useFieldValidation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [canResend, setCanResend] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      !validateAll({
        name: { value: name, rule: 'name' },
        email: { value: email, rule: 'email' },
        phone: { value: phone, rule: 'mobile' },
      })
    ) return;
    setBusy(true);
    setError('');
    setMessage('');
    setCanResend(false);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone }),
      });
      const data = await response.json();
      if (!response.ok) {
        setCanResend(Boolean(data.accountCreated));
        throw new Error(data.error || 'Unable to register.');
      }
      setMessage(data.message);
    } catch (requestError: any) {
      setError(requestError.message || 'Unable to register.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!validate('email', email, 'email')) return;
    const response = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    if (!response.ok) setError(data.error || 'Unable to resend the verification email.');
    else {
      setError('');
      setMessage(data.message);
      setCanResend(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
        <h1 className="text-2xl font-black text-navy-900">Create your HIA portal account</h1>
        <p className="text-xs text-slate-500 mt-2">Your account will be created as an applicant. Membership approval remains a separate process.</p>
        {message && <div className="mt-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{message}</div>}
        {error && <div className="mt-5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
        {canResend ? (
          <button type="button" onClick={resend} className="mt-4 text-xs font-bold text-royal-700 hover:underline">Resend verification email</button>
        ) : null}
        {!message && (
          <form onSubmit={submit} className="space-y-4 mt-6 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full name</label>
              <input value={name} onChange={(event) => { setName(event.target.value); validate('name', event.target.value, 'name'); }} onBlur={() => validate('name', name, 'name')} required minLength={2} maxLength={120} autoComplete="name" aria-invalid={Boolean(fieldErrors.name)} className={`w-full px-3 py-2.5 border rounded-lg ${fieldErrors.name ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.name} valid={validFields.name} />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email address</label>
              <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); validate('email', event.target.value, 'email'); }} onBlur={() => validate('email', email, 'email')} required maxLength={254} autoCapitalize="none" spellCheck={false} autoComplete="email" aria-invalid={Boolean(fieldErrors.email)} className={`w-full px-3 py-2.5 border rounded-lg ${fieldErrors.email ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.email} valid={validFields.email} />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Indian mobile number *</label>
              <input type="tel" inputMode="numeric" value={phone} onChange={(event) => { setPhone(event.target.value); validate('phone', event.target.value, 'mobile'); }} onBlur={() => validate('phone', phone, 'mobile')} required minLength={10} maxLength={16} autoComplete="tel" placeholder="+91 98765 43210" aria-invalid={Boolean(fieldErrors.phone)} className={`w-full px-3 py-2.5 border rounded-lg ${fieldErrors.phone ? 'border-red-500' : 'border-slate-300'}`} />
              <FieldValidationMessage error={fieldErrors.phone} valid={validFields.phone} />
            </div>
            <button type="submit" disabled={busy} className="w-full py-3 bg-navy-900 text-white rounded-xl font-bold disabled:opacity-50">
              {busy ? 'Creating account...' : 'Register'}
            </button>
          </form>
        )}
        <div className="mt-6 flex justify-between text-xs">
          <Link href="/auth" className="text-royal-700 font-bold hover:underline">Back to sign in</Link>
          <Link href="/join" className="text-royal-700 font-bold hover:underline">Membership application</Link>
        </div>
      </section>
    </main>
  );
}
