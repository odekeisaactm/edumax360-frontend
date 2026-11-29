'use client';

/**
 * Waiver copy history: every bulk copy with the status of the waivers it
 * created, plus "Approve pending" (older batches that came out pending) and
 * "Undo" (reverse approved / reject pending, with a reason).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X, Loader2, CheckCircle2, RotateCcw, History, AlertCircle } from 'lucide-react';
import { waiverCopyAPI } from '@/lib/fee.service';

interface Props {
  isOpen: boolean;
  canApprove: boolean;
  onClose: () => void;
  onChanged: () => void;
  onViewBatch: (batchId: number) => void;
  showToast: (type: 'success' | 'error', message: string) => void;
}

const errText = (e: any) =>
  e?.response?.data?.detail || e?.response?.data?.error || e?.message || 'Something went wrong';

export default function WaiverCopyHistory({ isOpen, canApprove, onClose, onChanged, onViewBatch, showToast }: Props) {
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [undoTarget, setUndoTarget] = useState<any | null>(null);
  const [undoReason, setUndoReason] = useState('');
  // The parent's showToast changes every render; keep it out of effect deps
  const toastRef = useRef(showToast);
  toastRef.current = showToast;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await waiverCopyAPI.listBatches({ page_size: 100 });
      setBatches(Array.isArray(res) ? res : res?.results ?? []);
    } catch (e) {
      toastRef.current('error', errText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isOpen) load(); }, [isOpen, load]);

  if (!isOpen) return null;

  const approvePending = async (b: any) => {
    setBusyId(b.id);
    try {
      const r = await waiverCopyAPI.approvePending(b.id);
      showToast('success', `${r.approved} waiver${r.approved !== 1 ? 's' : ''} approved`);
      await load();
      onChanged();
    } catch (e) {
      showToast('error', errText(e));
    } finally {
      setBusyId(null);
    }
  };

  const doUndo = async () => {
    if (!undoTarget || !undoReason.trim()) return;
    setBusyId(undoTarget.id);
    try {
      const r = await waiverCopyAPI.undo(undoTarget.id, undoReason.trim());
      showToast('success', `Copy undone: ${r.reversed} reversed, ${r.rejected} rejected`);
      setUndoTarget(null);
      setUndoReason('');
      await load();
      onChanged();
    } catch (e) {
      showToast('error', errText(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><History className="h-5 w-5 text-slate-500" /> Waiver Copy History</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-emerald-500" /></div>
          ) : batches.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-16">No bulk copies yet.</p>
          ) : batches.map(b => {
            const c = b.waiver_counts || {};
            const pending = c.pending || 0;
            const live = (c.approved || 0) + pending;
            const undone = (b.execution_log || []).some((l: any) => l?.action === 'undone');
            return (
              <div key={b.id} className="border border-slate-100 rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{b.title}</p>
                    <p className="text-xs text-slate-500">
                      {b.source_period_name} → {b.target_period_name} · by {b.created_by_name} · {new Date(b.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{b.status_display}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3 text-xs">
                  {['approved', 'pending', 'reversed', 'rejected'].map(s => (c[s] ? (
                    <span key={s} className={`px-2 py-0.5 rounded-md font-semibold ${
                      s === 'approved' ? 'bg-emerald-50 text-emerald-700' : s === 'pending' ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-600'}`}>{c[s]} {s}</span>
                  ) : null))}
                  {undone && <span className="px-2 py-0.5 rounded-md font-semibold bg-red-50 text-red-700">undone</span>}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button onClick={() => onViewBatch(b.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    View waivers
                  </button>
                  {canApprove && pending > 0 && (
                    <button onClick={() => approvePending(b)} disabled={busyId === b.id}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5">
                      {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Approve {pending} pending
                    </button>
                  )}
                  {canApprove && live > 0 && (
                    <button onClick={() => { setUndoTarget(b); setUndoReason(''); }} disabled={busyId === b.id}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50 flex items-center gap-1.5">
                      <RotateCcw className="h-3.5 w-3.5" /> Undo copy
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {undoTarget && (
        <div className="fixed inset-0 z-[70] bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h4 className="text-center font-bold text-slate-900">Undo “{undoTarget.title}”?</h4>
            <p className="text-center text-sm text-slate-500 mt-1 mb-4">
              Approved waivers from this copy are reversed (the fees become payable again) and pending ones rejected.
              Waivers this copy replaced are not restored.
            </p>
            <input value={undoReason} onChange={e => setUndoReason(e.target.value)} placeholder="Reason (required)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setUndoTarget(null)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
              <button onClick={doUndo} disabled={!undoReason.trim() || busyId === undoTarget.id}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl disabled:opacity-50 flex items-center justify-center gap-2">
                {busyId === undoTarget.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Undo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
