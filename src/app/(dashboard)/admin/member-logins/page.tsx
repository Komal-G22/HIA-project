'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { KeyRound, Loader2, Send, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';

type MemberLogin = {
  id: string;
  code: string;
  companyName: string;
  email: string;
  status: 'NOT_SENT' | 'SENT' | 'ACTIVE';
  tempPasswordSentAt: string | null;
};

const STATUS_LABEL: Record<MemberLogin['status'], { text: string; className: string }> = {
  NOT_SENT: { text: 'Not sent', className: 'bg-slate-100 text-slate-700' },
  SENT: { text: 'Temporary password sent', className: 'bg-amber-100 text-amber-900' },
  ACTIVE: { text: 'Password changed', className: 'bg-green-100 text-green-800' },
};

export default function MemberLoginsPage() {
  const [logins, setLogins] = useState<MemberLogin[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [sender, setSender] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/member-logins', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load member logins.');
      setLogins(data.logins);
      setEmailConfigured(data.emailConfigured);
      setSender(data.sender);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return logins;
    return logins.filter(
      (l) =>
        l.code.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q)
    );
  }, [logins, query]);

  const withEmail = logins.filter((l) => l.email);

  const saveEmail = async (login: MemberLogin) => {
    const value = (drafts[login.id] ?? login.email).trim();
    if (value === login.email) return;
    setSavingId(login.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/member-logins/${login.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the email.');
      setLogins((current) => current.map((l) => (l.id === login.id ? { ...l, email: data.email } : l)));
      setDrafts((current) => {
        const next = { ...current };
        delete next[login.id];
        return next;
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: `${login.code}: ${err.message}` });
    } finally {
      setSavingId(null);
    }
  };

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = async (ids: string[]) => {
    const targets = logins.filter((l) => ids.includes(l.id) && l.email);
    if (targets.length === 0) {
      setMessage({ type: 'error', text: 'None of the selected members has an email address yet.' });
      return;
    }
    const resend = targets.filter((t) => t.status !== 'NOT_SENT').length;
    const ok = window.confirm(
      `Email a new temporary password to ${targets.length} member${targets.length === 1 ? '' : 's'}` +
        `${sender ? ` from ${sender}` : ''}?` +
        (resend ? `\n\n${resend} of them already have a login; their current password will be replaced.` : '')
    );
    if (!ok) return;
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/member-logins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: targets.map((t) => t.id) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send emails.');
      const failed = data.results.filter((r: any) => !r.ok);
      const sentCount = data.results.length - failed.length;
      setMessage(
        failed.length
          ? {
              type: 'error',
              text: `Sent ${sentCount}. Failed: ${failed.map((f: any) => `${f.code} (${f.error})`).join(', ')}`,
            }
          : { type: 'ok', text: `Login details sent to ${sentCount} member${sentCount === 1 ? '' : 's'}.` }
      );
      setSelected(new Set());
      await load();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-navy-900">
            <KeyRound className="h-6 w-6 text-royal-700" /> Member Logins
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Members sign in with their HIA code (e.g. HIA01). Add each member&apos;s email, then send them a
            temporary password. They must choose their own password at first sign-in.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={sending || selected.size === 0}
            onClick={() => send(Array.from(selected))}
            className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-4 py-2 text-sm font-bold text-white hover:bg-royal-800 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send to selected ({selected.size})
          </button>
          <button
            type="button"
            disabled={sending || withEmail.filter((l) => l.status === 'NOT_SENT').length === 0}
            onClick={() => send(withEmail.filter((l) => l.status === 'NOT_SENT').map((l) => l.id))}
            className="rounded-lg border border-royal-700 px-4 py-2 text-sm font-bold text-royal-700 hover:bg-royal-50 disabled:opacity-50"
          >
            Send to all not yet sent ({withEmail.filter((l) => l.status === 'NOT_SENT').length})
          </button>
        </div>
      </div>

      {!loading && !emailConfigured && (
        <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p>
            Email sending is not set up yet. Add <code>EMAIL_PROVIDER=&quot;gmail&quot;</code>,{' '}
            <code>GMAIL_USER</code> and <code>GMAIL_APP_PASSWORD</code> to <code>.env.local</code> and restart the
            server. You can still add email addresses now.
          </p>
        </div>
      )}

      {message && (
        <div
          role="status"
          className={`flex gap-2 rounded-xl p-3 text-sm ${
            message.type === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.type === 'ok' ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-2xl font-bold text-navy-900">{logins.length}</p>
          <p className="text-xs text-slate-500">Member logins</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-2xl font-bold text-navy-900">{withEmail.length}</p>
          <p className="text-xs text-slate-500">Have an email address</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-2xl font-bold text-navy-900">{logins.filter((l) => l.status === 'ACTIVE').length}</p>
          <p className="text-xs text-slate-500">Changed their password</p>
        </div>
      </div>

      <div className="rounded-xl bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 p-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by code, company or email"
            className="flex-1 text-sm outline-none"
          />
        </div>
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">
                    <input
                      type="checkbox"
                      aria-label="Select all shown"
                      checked={filtered.length > 0 && filtered.every((l) => selected.has(l.id))}
                      onChange={(e) =>
                        setSelected(e.target.checked ? new Set(filtered.map((l) => l.id)) : new Set())
                      }
                    />
                  </th>
                  <th className="p-3">Code</th>
                  <th className="p-3">Company</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Status</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((login) => {
                  const draft = drafts[login.id] ?? login.email;
                  const dirty = draft.trim() !== login.email;
                  return (
                    <tr key={login.id} className="border-t border-slate-100">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${login.code}`}
                          checked={selected.has(login.id)}
                          onChange={() => toggle(login.id)}
                        />
                      </td>
                      <td className="p-3 font-mono font-bold text-navy-900">{login.code}</td>
                      <td className="p-3">{login.companyName}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="email"
                            value={draft}
                            placeholder="Add email"
                            onChange={(e) => setDrafts({ ...drafts, [login.id]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEmail(login);
                            }}
                            className="w-56 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                          />
                          {dirty && (
                            <button
                              type="button"
                              onClick={() => saveEmail(login)}
                              disabled={savingId === login.id}
                              className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold text-white"
                            >
                              {savingId === login.id ? '…' : 'Save'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${STATUS_LABEL[login.status].className}`}
                        >
                          {STATUS_LABEL[login.status].text}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          disabled={!login.email || dirty || sending}
                          onClick={() => send([login.id])}
                          className="text-xs font-bold text-royal-700 hover:underline disabled:text-slate-300 disabled:no-underline"
                        >
                          {login.status === 'NOT_SENT' ? 'Send login' : 'Resend'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
