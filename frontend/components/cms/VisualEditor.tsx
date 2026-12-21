'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Pencil, Save, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { CmsVisualPath } from '@/lib/cms/visualEdit';

type VisualEditTarget =
  | { kind: 'siteContent'; key: string; path: CmsVisualPath }
  | { kind: 'announcement'; id: string; field: 'title' | 'content' };

type EditorRequest = {
  target: VisualEditTarget;
  value: string;
  label: string;
  inputType: 'text' | 'email' | 'tel' | 'url' | 'multiline';
};

type VisualEditContextValue = {
  enabled: boolean;
  openEditor: (request: EditorRequest) => void;
};

const VisualEditContext = createContext<VisualEditContextValue>({
  enabled: false,
  openEditor: () => undefined,
});

const VISUAL_EDIT_SESSION_KEY = 'hia-visual-edit-enabled';

export function VisualEditor({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const [editor, setEditor] = useState<EditorRequest | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const requested = url.searchParams.get('visualEdit') === '1';
    const sessionEnabled = window.sessionStorage.getItem(VISUAL_EDIT_SESSION_KEY) === '1';
    if (!requested && !sessionEnabled) return;

    let active = true;
    fetch('/api/admin/visual-editor', { cache: 'no-store' })
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          window.sessionStorage.removeItem(VISUAL_EDIT_SESSION_KEY);
          setEnabled(false);
          return;
        }
        const result = await response.json();
        if (result.enabled !== true) {
          window.sessionStorage.removeItem(VISUAL_EDIT_SESSION_KEY);
          setEnabled(false);
          return;
        }
        window.sessionStorage.setItem(VISUAL_EDIT_SESSION_KEY, '1');
        setEnabled(true);
        if (requested) {
          url.searchParams.delete('visualEdit');
          window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
        }
      })
      .catch(() => {
        if (!active) return;
        window.sessionStorage.removeItem(VISUAL_EDIT_SESSION_KEY);
        setEnabled(false);
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  const openEditor = useCallback((request: EditorRequest) => {
    setEditor(request);
  }, []);

  const disable = () => {
    window.sessionStorage.removeItem(VISUAL_EDIT_SESSION_KEY);
    setEnabled(false);
    setEditor(null);
  };

  return (
    <VisualEditContext.Provider value={{ enabled, openEditor }}>
      {children}
      {enabled && (
        <div className="fixed right-3 top-3 z-[100] flex items-center gap-3 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white shadow-xl">
          <span>Visual editing is on</span>
          <button
            type="button"
            onClick={disable}
            className="rounded-lg border border-white/30 px-2.5 py-1 hover:bg-white/10"
          >
            Exit
          </button>
        </div>
      )}
      {enabled && editor && (
        <VisualEditDialog
          request={editor}
          onClose={() => setEditor(null)}
        />
      )}
    </VisualEditContext.Provider>
  );
}

function VisualEditDialog({
  request,
  onClose,
}: {
  request: EditorRequest;
  onClose: () => void;
}) {
  const [value, setValue] = useState(request.value);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const response = request.target.kind === 'siteContent'
        ? await fetch('/api/content', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'field',
              key: request.target.key,
              fieldPath: request.target.path,
              value,
            }),
          })
        : await fetch(`/api/announcements/${encodeURIComponent(request.target.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ [request.target.field]: value }),
          });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this content.');
      setSaved(true);
      window.setTimeout(() => window.location.reload(), 500);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this content.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-950/50 p-3 sm:items-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="visual-editor-title"
        className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="visual-editor-title" className="text-lg font-bold text-navy-900">
              Edit {request.label}
            </h2>
            <p className="mt-1 text-xs text-slate-500">Changes publish to the existing website content record.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cancel editing" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        {request.inputType === 'multiline' ? (
          <textarea
            autoFocus
            maxLength={20000}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            rows={6}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-800 focus:border-royal-700 focus:outline-none focus:ring-2 focus:ring-royal-100"
          />
        ) : (
          <input
            autoFocus
            type={request.inputType}
            maxLength={20000}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-800 focus:border-royal-700 focus:outline-none focus:ring-2 focus:ring-royal-100"
          />
        )}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {saved && <p role="status" className="mt-3 text-sm text-green-700">Saved. Refreshing public content…</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={() => void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </section>
    </div>
  );
}

export function CmsEditable({
  target,
  value,
  label,
  children,
  editable = true,
  inputType = 'text',
}: {
  target: VisualEditTarget;
  value: string;
  label: string;
  children: ReactNode;
  editable?: boolean;
  inputType?: EditorRequest['inputType'];
}) {
  const { enabled, openEditor } = useContext(VisualEditContext);
  if (!enabled || !editable) return <>{children}</>;

  const cmsKey = target.kind === 'siteContent' ? target.key : `announcement:${target.id}`;
  const cmsPath = target.kind === 'siteContent' ? JSON.stringify(target.path) : target.field;

  return (
    <span
      data-cms-key={cmsKey}
      data-cms-path={cmsPath}
      className="group relative inline rounded-sm outline outline-1 outline-dashed outline-royal-400/70 outline-offset-2"
    >
      {children}
      <button
        type="button"
        aria-label={`Edit ${label}`}
        title={`Edit ${label}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          openEditor({ target, value, label, inputType });
        }}
        className="absolute -right-5 -top-3 z-10 rounded-full bg-white p-1 text-royal-800 shadow ring-1 ring-royal-200 hover:bg-royal-50"
      >
        <Pencil className="h-3 w-3" />
      </button>
    </span>
  );
}
