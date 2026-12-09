'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type GoogleConfig = {
  clientId: string;
  nonce: string;
};

type GoogleCredentialResponse = {
  credential?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            nonce: string;
            auto_select: false;
            ux_mode: 'popup';
          }): void;
          renderButton(
            parent: HTMLElement,
            options: {
              theme: 'outline';
              size: 'large';
              text: 'continue_with';
              shape: 'rectangular';
              width: number;
            }
          ): void;
        };
      };
    };
  }
}

function getLocalRedirect(redirectUrl: string, role: string) {
  const defaultPath =
    role === 'ADMIN' ? '/admin' : role === 'MEMBER' ? '/member' : '/application-status';
  if (!redirectUrl.startsWith('/') || redirectUrl.startsWith('//') || redirectUrl.includes('\\')) {
    return defaultPath;
  }
  try {
    const parsed = new URL(redirectUrl, window.location.origin);
    if (parsed.origin !== window.location.origin) return defaultPath;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return defaultPath;
  }
}

export default function GoogleSignInButton({
  redirectUrl,
}: {
  redirectUrl: string;
}) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [config, setConfig] = useState<GoogleConfig | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const prepareSignIn = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/google/nonce', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Google Sign-In is unavailable.');
      if (typeof data.clientId !== 'string' || typeof data.nonce !== 'string') {
        throw new Error('Google Sign-In configuration is incomplete.');
      }
      setConfig({ clientId: data.clientId, nonce: data.nonce });
      setError('');
    } catch (reason) {
      setConfig(null);
      setError(reason instanceof Error ? reason.message : 'Google Sign-In is unavailable.');
    }
  }, []);

  useEffect(() => {
    void prepareSignIn();
  }, [prepareSignIn]);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        const message = 'Google did not return an identity token. Please try again.';
        await prepareSignIn();
        setError(message);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const result = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential: response.credential }),
        });
        const data = await result.json();
        if (!result.ok || !data.success || typeof data.role !== 'string') {
          throw new Error(data.error || 'Unable to sign in with Google.');
        }
        router.replace(getLocalRedirect(redirectUrl, data.role));
        router.refresh();
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : 'Unable to sign in with Google.';
        await prepareSignIn();
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [prepareSignIn, redirectUrl, router]
  );

  useEffect(() => {
    const google = window.google;
    const container = buttonRef.current;
    if (!scriptReady || !config || !google || !container) return;

    container.replaceChildren();
    google.accounts.id.initialize({
      client_id: config.clientId,
      nonce: config.nonce,
      callback: (response) => void handleCredential(response),
      auto_select: false,
      ux_mode: 'popup',
    });
    google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      width: 360,
    });
  }, [config, handleCredential, scriptReady]);

  return (
    <div className="space-y-2">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onError={() => setError('Google Sign-In could not load. Use HIA password sign-in instead.')}
      />
      {config ? (
        <div
          ref={buttonRef}
          className={`flex min-h-11 justify-center ${loading ? 'pointer-events-none opacity-50' : ''}`}
          aria-label="Continue with Google"
        />
      ) : (
        <button
          type="button"
          onClick={() => void prepareSignIn()}
          disabled={loading}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? 'Preparing Google Sign-In…' : 'Continue with Google'}
        </button>
      )}
      {error && <p role="alert" className="text-center text-xs text-red-700">{error}</p>}
      {loading && <p role="status" className="text-center text-xs text-slate-500">Verifying your HIA account…</p>}
    </div>
  );
}
