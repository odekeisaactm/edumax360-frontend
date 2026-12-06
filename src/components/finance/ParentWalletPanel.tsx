'use client';

/**
 * Read-only view of a parent's own wallet for finance staff (guardian profile).
 * Parents fund it online themselves; staff only see it here. Hidden for staff
 * without finance access.
 */
import React, { useEffect, useState } from 'react';
import { parentWalletAPI, naira, type ParentWalletMovement } from '@/lib/parentWallet.service';
import { Wallet, ArrowDownLeft, ArrowUpRight, Loader2 } from 'lucide-react';

export default function ParentWalletPanel({ parentId }: { parentId: number }) {
  const [data, setData] = useState<{ balance: string; pending_fundings: number; recent: ParentWalletMovement[] } | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let live = true;
    parentWalletAPI.forParent(parentId)
      .then(d => { if (live) setData(d); })
      .catch(() => { if (live) setHidden(true); });
    return () => { live = false; };
  }, [parentId]);

  if (hidden) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center"><Wallet className="h-4 w-4 text-white" /></div>
          <div>
            <p className="text-sm font-bold text-slate-800">Parent wallet</p>
            <p className="text-[11px] text-slate-400">Funded online by the parent · read only</p>
          </div>
        </div>
        <p className="text-lg font-black text-slate-900">{data ? naira(data.balance) : '…'}</p>
      </div>
      {!data ? (
        <div className="py-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-indigo-500" /></div>
      ) : data.recent.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">No wallet activity yet.</p>
      ) : (
        <ul className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
          {data.recent.map(r => {
            const credit = r.type === 'funding' || r.type === 'from_ward';
            return (
              <li key={r.id} className="px-5 py-2.5 flex items-center gap-3 text-sm">
                {credit ? <ArrowDownLeft className="h-4 w-4 text-emerald-500 shrink-0" /> : <ArrowUpRight className="h-4 w-4 text-indigo-500 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-700 truncate">{r.reason || r.type_display}</p>
                  <p className="text-[11px] text-slate-400">{new Date(r.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{r.reference ? ` · ${r.reference}` : ''}</p>
                </div>
                <span className={`font-bold ${credit ? 'text-emerald-600' : 'text-slate-700'}`}>{credit ? '+' : '−'}{naira(r.amount)}</span>
              </li>
            );
          })}
        </ul>
      )}
      {data && data.pending_fundings > 0 && (
        <p className="px-5 py-2 text-[11px] text-amber-700 bg-amber-50 border-t border-amber-100">{data.pending_fundings} online top-up(s) started but not yet paid.</p>
      )}
    </div>
  );
}
