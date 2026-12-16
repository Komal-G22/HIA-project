'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { getPasswordPolicyError, getPasswordRequirements, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/shared/passwordPolicy';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!data.user) router.replace('/auth?redirect=/auth/change-password');
        else setUser(data.user);
      })
      .catch(() => router.replace('/auth'));
  }, [router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    const passwordError = getPasswordPolicyError(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to change the password.');
      router.push(data.role === 'ADMIN' ? '/admin' : data.role === 'MEMBER' ? '/member' : '/application-status');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <div className="min-h-screen" />;

  const inputClass =
    'w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-royal-700';
  const passwordRequirements = getPasswordRequirements(newPassword);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg space-y-5">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-royal-100 p-2.5 text-royal-800">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-navy-900">
              {user.mustChangePassword ? 'Set your own password' : 'Change password'}
            </h1>
            <p className="text-xs text-slate-500">
              {user.memberCode ? `${user.memberCode} · ` : ''}
              {user.companyName || user.name}
            </p>
          </div>
        </div>
        {user.mustChangePassword && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            You signed in with a temporary password. Choose a new password to continue.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">
            {user.mustChangePassword ? 'Temporary password (from your email)' : 'Current password'}
          </span>
          <div className="relative">
            <input
              type={showCurrentPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
              aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
              title={showCurrentPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none focus:text-royal-700 p-0.5 rounded"
            >
              {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">New password</span>
          <div className="relative">
            <input
              type={showNewPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={PASSWORD_MIN_LENGTH}
              maxLength={PASSWORD_MAX_LENGTH}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              title={showNewPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none focus:text-royal-700 p-0.5 rounded"
            >
              {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <span className="mt-1 block text-xs text-slate-500">
            At least 10 characters, including uppercase, lowercase, a number, and a special character.
          </span>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-[11px] sm:grid-cols-2" aria-label="Password requirements">
            {passwordRequirements.map((rule) => (
              <li key={rule.key} className={rule.met ? 'text-emerald-700' : 'text-slate-500'}>
                {rule.met ? '✓' : '•'} {rule.label}
              </li>
            ))}
          </ul>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-slate-700">Confirm new password</span>
          <div className="relative">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              title={showConfirmPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none focus:text-royal-700 p-0.5 rounded"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </label>
        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-royal-700 py-3 text-sm font-bold text-white hover:bg-royal-800 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save new password
        </button>
      </form>
    </div>
  );
}
