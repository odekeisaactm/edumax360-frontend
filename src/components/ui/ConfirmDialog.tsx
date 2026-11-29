'use client';

/**
 * Styled replacements for window.confirm() and window.alert().
 *
 * Anywhere (components, handlers, plain helper functions):
 *   if (!(await confirmDialog({ title: 'Delete invoice?', message: '…', confirmText: 'Delete', tone: 'danger' }))) return;
 *   alertDialog({ title: 'Upload failed', message: '…', tone: 'danger' });
 *
 * <DialogHost /> is mounted once in the root layout and shows them.
 * useConfirm() is kept for components that prefer a local dialog.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, CheckCircle2, Info } from 'lucide-react';

export interface ConfirmOptions {
  title: string;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** danger = red button and warning icon; success = green tick (alerts) */
  tone?: 'danger' | 'default' | 'success';
}

interface Request extends ConfirmOptions {
  kind: 'confirm' | 'alert';
  resolve: (ok: boolean) => void;
}

// ── Global queue used by confirmDialog / alertDialog ──────────────────────────
let listener: ((r: Request) => void) | null = null;
const pending: Request[] = [];

function push(r: Request) {
  if (listener) listener(r);
  else pending.push(r);
}

/** Styled yes/no question. Resolves true when confirmed. */
export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise(resolve => push({ ...opts, kind: 'confirm', resolve }));
}

/** Styled message with a single OK button. */
export function alertDialog(opts: ConfirmOptions | string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const o = typeof opts === 'string' ? { title: opts } : opts;
  return new Promise(resolve => push({ ...o, kind: 'alert', resolve: () => resolve() }));
}

function DialogCard({ req, onClose }: { req: Request; onClose: (ok: boolean) => void }) {
  const tone = req.tone ?? (req.kind === 'alert' ? 'default' : 'default');
  const icon = tone === 'danger'
    ? <AlertTriangle className="h-7 w-7 text-rose-500" />
    : tone === 'success'
      ? <CheckCircle2 className="h-7 w-7 text-emerald-500" />
      : req.kind === 'alert' ? <Info className="h-7 w-7 text-indigo-500" /> : <HelpCircle className="h-7 w-7 text-indigo-500" />;
  const iconBg = tone === 'danger' ? 'bg-rose-50' : tone === 'success' ? 'bg-emerald-50' : 'bg-indigo-50';
  const btn = tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : tone === 'success' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => onClose(false)}>
      <div role="dialog" aria-modal="true" className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="p-6 text-center">
          <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-3 ${iconBg}`}>{icon}</div>
          <h3 className="text-lg font-bold text-slate-900">{req.title}</h3>
          {req.message && <div className="text-sm text-slate-500 mt-1.5 whitespace-pre-line">{req.message}</div>}
        </div>
        <div className="flex gap-2 p-4 bg-slate-50 border-t border-slate-100">
          {req.kind === 'confirm' && (
            <button onClick={() => onClose(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100">
              {req.cancelText || 'Cancel'}
            </button>
          )}
          <button autoFocus onClick={() => onClose(true)} className={`flex-1 py-2.5 rounded-xl text-white text-sm font-bold ${btn}`}>
            {req.confirmText || (req.kind === 'alert' ? 'OK' : 'Confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Mount once (root layout). Shows confirmDialog / alertDialog requests in order. */
export function DialogHost() {
  const [queue, setQueue] = useState<Request[]>([]);
  useEffect(() => {
    listener = r => setQueue(q => [...q, r]);
    if (pending.length) setQueue(q => [...q, ...pending.splice(0)]);
    return () => { listener = null; };
  }, []);
  const current = queue[0];
  const close = useCallback((ok: boolean) => {
    setQueue(q => {
      q[0]?.resolve(q[0].kind === 'alert' ? true : ok);
      return q.slice(1);
    });
  }, []);
  return current ? <DialogCard req={current} onClose={close} /> : null;
}

/** Local variant: const [confirm, dialog] = useConfirm(); render {dialog}. */
export function useConfirm(): [(opts: ConfirmOptions) => Promise<boolean>, React.ReactNode] {
  const [req, setReq] = useState<Request | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>(resolve => {
    resolver.current = resolve;
    setReq({ ...o, kind: 'confirm', resolve });
  }), []);
  const close = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setReq(null);
  }, []);
  return [confirm, req ? <DialogCard req={req} onClose={close} /> : null];
}
