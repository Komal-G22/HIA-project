'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  FileCheck,
} from 'lucide-react';

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login';
  const redirectUrl = searchParams.get('redirect') || '';

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialTab);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
      } else {
        if (redirectUrl) {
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

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotSuccess(true);
  };

  const fillCredentials = (role: 'admin' | 'member' | 'applicant') => {
    if (role === 'admin') {
      setEmail('admin@hia.org');
      setPassword('admin123');
    } else if (role === 'member') {
      setEmail('member@abcmanufacturing.com');
      setPassword('member123');
    } else {
      setEmail('applicant@newtechind.com');
      setPassword('applicant123');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-3 group mb-4">
          <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center text-lime shadow-md group-hover:bg-royal-900 transition-colors">
            <Building2 className="w-7 h-7" />
          </div>
          <span className="text-2xl font-black text-navy-900 tracking-tight">HIA Portal</span>
        </Link>
        <h2 className="text-2xl font-black text-navy-900 tracking-tight">
          Harohalli Industrial Association
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Official Access Gateway for Member Enterprises & Administration
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl border border-slate-200 sm:rounded-2xl sm:px-10">
          {/* Dual Tabs */}
          <div className="flex border-b border-slate-200 mb-6">
            <button
              onClick={() => {
                setActiveTab('login');
                setError('');
              }}
              className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-colors ${
                activeTab === 'login'
                  ? 'border-royal-700 text-royal-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Approved Member Login
            </button>
            <button
              onClick={() => {
                setActiveTab('signup');
                setError('');
              }}
              className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-colors ${
                activeTab === 'signup'
                  ? 'border-royal-700 text-royal-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Apply for New Membership
            </button>
          </div>

          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. member@abcmanufacturing.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                  />
                </div>
              </div>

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
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                  />
                </div>
              </div>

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

              {/* DEMO ACCOUNTS QUICK-FILL */}
              <div className="pt-4 border-t border-slate-100">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 text-center">
                  Demonstration Accounts Quick-Fill:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => fillCredentials('admin')}
                    className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[11px] font-semibold text-navy-900 truncate"
                  >
                    👑 Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials('member')}
                    className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[11px] font-semibold text-royal-800 truncate"
                  >
                    🏢 Member
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials('applicant')}
                    className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[11px] font-semibold text-slate-700 truncate"
                  >
                    📝 Applicant
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-6 text-center py-2">
              <div className="w-14 h-14 bg-lightBlue-100 text-royal-800 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Building2 className="w-7 h-7" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-navy-900 mb-2">
                  Industry Membership Enrollment
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  New industrial units operating in Harohalli Phases 1, 2, and 3 must submit an online membership application with statutory certificates.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 text-left space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Company Incorporation & GST Details</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Authorized Representative ID Proof</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Secretariat Scrutiny & Annual Membership Verification</span>
                </div>
              </div>

              <Link
                href="/join"
                className="w-full py-3.5 px-4 rounded-xl bg-lime hover:bg-lime-light text-navy-900 font-black text-xs transition-colors shadow block"
              >
                Start Online Membership Application →
              </Link>

              <div className="pt-2 text-xs text-slate-500">
                Already submitted an application?{' '}
                <Link href="/application-status" className="text-royal-700 font-bold hover:underline">
                  Track Application Status
                </Link>
              </div>
            </div>
          )}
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
                <h3 className="text-base font-bold text-navy-900 mb-2">Password Reset Instructions Sent</h3>
                <p className="text-xs text-slate-600 mb-6">
                  If an account exists for {forgotEmail}, a secure password reset link has been dispatched to your registered email.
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
                <h3 className="text-base font-bold text-navy-900 mb-1">Reset Your Password</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Enter your registered representative email to receive a password reset link.
                </p>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="member@company.com"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-royal-700"
                    />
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
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading portal...</p>
        </div>
      </div>
    }>
      <AuthContent />
    </Suspense>
  );
}
