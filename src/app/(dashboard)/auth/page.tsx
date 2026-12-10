
'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FieldValidationMessage,
  useFieldValidation,
} from '@/components/forms/validation';
import GoogleSignInButton from '@/frontend/components/auth/GoogleSignInButton';
import {
  Building2,
  Lock,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';

function AuthContent() {
  const { errors: fieldErrors, validFields, validate, validateAll } = useFieldValidation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectUrl = searchParams.get('redirect') || '';

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginErrorCode, setLoginErrorCode] = useState('');

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState('');

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !validateAll({
        email: { value: email, rule: 'required' },
        password: { value: password, rule: 'required' },
      })
    ) return;
    setLoading(true);
    setError('');
    setLoginErrorCode('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoginErrorCode(data.code || '');
      } else {
        if (data.user.mustChangePassword) {
          router.push('/auth/change-password');
        } else if (redirectUrl) {
          router.push(redirectUrl);
        } else if (data.user.role === 'ADMIN') {
          router.push('/admin');
        } else if (data.user.role === 'MEMBER') {
          router.push('/member');
        } else {
          router.push('/application-status');
        }

        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || 'Error communicating with server');
    } finally {
      setLoading(false);
    }
  };

  // Forgot password handler
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate('forgotEmail', forgotEmail, 'email')) return;
    setForgotError('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      if (!res.ok) throw new Error('Unable to request password reset. Please try again later.');
      setForgotSuccess(true);
    } catch (err: any) {
      setForgotError(err.message || 'Unable to request password reset.');
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to resend verification email.');
      setError(data.message || 'If the account needs verification, an email will be sent shortly.');
    } catch (err: any) {
      setError(err.message || 'Unable to resend verification email.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-3 group mb-4">
          <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center text-lime shadow-md group-hover:bg-royal-900 transition-colors">
            <Building2 className="w-7 h-7" />
          </div>

          <span className="text-2xl font-black text-navy-900 tracking-tight">
            HIA Portal
          </span>
        </Link>

        <h2 className="text-2xl font-black text-navy-900 tracking-tight">
          Welcome to HIA
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Sign in to HIA Portal
        </p>
      </div>

      {/* Login Card */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl border border-slate-200 sm:rounded-2xl sm:px-10">
          <div className="space-y-6">
            <GoogleSignInButton redirectUrl={redirectUrl} />
            <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              or use your HIA password
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Error Message */}
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {['EMAIL_NOT_VERIFIED', 'PASSWORD_SETUP_REQUIRED'].includes(loginErrorCode) && (
                <button type="button" onClick={handleResendVerification} className="text-xs font-bold text-royal-700 hover:underline">
                  Resend account verification or password setup email
                </button>
              )}

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email or HIA Member Code
                </label>

                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

                  <input
                    type="text"
                    name="username"
                    autoComplete="username"
                    required
                    maxLength={254}
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); validate('email', e.target.value, 'required'); }}
                    onBlur={() => validate('email', email, 'required')}
                    aria-invalid={Boolean(fieldErrors.email)}
                    placeholder="e.g. HIA01 or name@company.com"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.email ? 'border-red-500' : 'border-slate-300'}`}
                  />
                  <FieldValidationMessage error={fieldErrors.email} valid={validFields.email} />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Password
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotSuccess(false);
                      setForgotModalOpen(true);
                    }}
                    className="text-[11px] font-semibold text-royal-700 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      maxLength={128}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); validate('password', e.target.value, 'required'); }}
                      onBlur={() => validate('password', password, 'required')}
                      aria-invalid={Boolean(fieldErrors.password)}
                      placeholder="Enter your password"
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.password ? 'border-red-500' : 'border-slate-300'}`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none focus:text-royal-700 p-0.5 rounded"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <FieldValidationMessage error={fieldErrors.password} valid={validFields.password} />
                </div>
              </div>

              {/* Sign In Button */}
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs transition-colors shadow disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? 'Authenticating...' : 'Sign In to Portal'}

                  <ArrowRight className="w-4 h-4 text-lime" />
                </button>
              </div>

            </form>
            <Link
              href="/auth/first-login"
              className="block rounded-xl border border-lime bg-lime/10 px-4 py-3 text-center text-xs text-navy-900 hover:bg-lime/20"
            >
              <span className="font-bold">HIA member signing in for the first time?</span>
              <br />
              Get your username and password by email
            </Link>
            <p className="text-center text-xs text-slate-500">
              New company applying for membership?{' '}
              <Link href="/auth/register" className="font-bold text-royal-700 hover:underline">
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">

            <button
              onClick={() => setForgotModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {forgotSuccess ? (

              <div className="text-center py-6">

                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <h3 className="text-base font-bold text-navy-900 mb-2">
                  Password Reset Instructions Sent
                </h3>

                <p className="text-xs text-slate-600 mb-6">
                  If an account exists for {forgotEmail}, a secure password
                  reset link has been dispatched to your registered email.
                </p>

                <button
                  onClick={() => setForgotModalOpen(false)}
                  className="px-6 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold"
                >
                  Return to Login
                </button>

              </div>

            ) : (

              <div>

                <h3 className="text-base font-bold text-navy-900 mb-1">
                  Reset Your Password
                </h3>

                <p className="text-xs text-slate-500 mb-4">
                  Enter your registered representative email to receive a
                  password reset link.
                </p>

                <form
                  onSubmit={handleForgotPassword}
                  className="space-y-4"
                >
                  {forgotError && <p className="text-xs text-red-600">{forgotError}</p>}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>

                    <input
                      type="email"
                      required
                      maxLength={254}
                      autoCapitalize="none"
                      spellCheck={false}
                      value={forgotEmail}
                      onChange={(e) => { setForgotEmail(e.target.value); validate('forgotEmail', e.target.value, 'email'); }}
                      onBlur={() => validate('forgotEmail', forgotEmail, 'email')}
                      aria-invalid={Boolean(fieldErrors.forgotEmail)}
                      placeholder="member@company.com"
                      className={`w-full px-3 py-2 border rounded-lg text-xs focus:ring-2 focus:ring-royal-700 ${fieldErrors.forgotEmail ? 'border-red-500' : 'border-slate-300'}`}
                    />
                    <FieldValidationMessage error={fieldErrors.forgotEmail} valid={validFields.forgotEmail} />
                  </div>

                  <div className="flex justify-end gap-2">

                    <button
                      type="button"
                      onClick={() => setForgotModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="px-5 py-2 text-xs font-bold bg-navy-900 text-white rounded-lg hover:bg-royal-900"
                    >
                      Send Reset Link
                    </button>

                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>

            <p className="text-xs font-semibold text-slate-600">
              Loading portal...
            </p>
          </div>
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
