'use client';

/**
 * Tuckshop Wallet — each child's tuckshop balance, today's spend, and the
 * parent's daily spending limit (empty or 0 = no limit). The school's own
 * limit still applies; the lower one wins at the till.
 */
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { parentWalletAPI, naira, errText, type ParentWalletSummary, type ParentWalletWard } from '@/lib/parentWallet.service';
import { alertDialog } from '@/components/ui/ConfirmDialog';
import { UtensilsCrossed, Loader2, Plus, Gauge, Check, RefreshCw } from 'lucide-react';

export default function TuckshopWalletPage() {
  const [data, setData] = useState<ParentWalletSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await parentWalletAPI.summary()); }
    catch (e) { alertDialog({ title: 'Could not load tuckshop wallets', message: errText(e), tone: 'danger' }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center"><UtensilsCrossed className="h-4 w-4 text-white" /></div>
        <div className="flex-1">
          <h1 className="text-base sm:text-lg font-black text-slate-900">Tuckshop Wallet</h1>
          <p className="text-[11px] text-slate-500">Balances and daily spending limits for your children.</p>
        </div>
        <div className="text-right hidden sm:block">
          <p className="text-[10px] uppercase font-bold text-slate-400">My wallet</p>
          <p className="text-base font-black text-slate-900">{naira(data?.balance)}</p>
        </div>
        <button onClick={load} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
      </div>

      {loading && !data ? (
        <div className="py-16 flex justify-center"><Loader2 className="h-7 w-7 animate-spin text-amber-500" /></div>
      ) : data && data.wards.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-10">No active children are linked to your account.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {data?.wards.map(w => <WardCard key={w.id} ward={w} onSaved={load} />)}
        </div>
      )}
    </div>
  );
}

function WardCard({ ward, onSaved }: { ward: ParentWalletWard; onSaved: () => void }) {
  const [limit, setLimit] = useState(ward.canteen_daily_limit ? String(Number(ward.canteen_daily_limit)) : '');
  const [busy, setBusy] = useState(false);
  const current = ward.canteen_daily_limit ? Number(ward.canteen_daily_limit) : 0;
  const spent = Number(ward.spent_today);
  const dirty = (Number(limit) || 0) !== current;
  const pct = current > 0 ? Math.min(100, Math.round((spent / current) * 100)) : 0;

  const save = async () => {
    setBusy(true);
    try {
      const n = Number(limit);
      const r = await parentWalletAPI.setDailyLimit(ward.id, n > 0 ? n : null);
      alertDialog({ title: r.message, message: n > 0 ? `${ward.name} can spend up to ${naira(n)} a day at the tuckshop.` : `${ward.name} has no daily limit from you.`, tone: 'success' });
      onSaved();
    } catch (e) {
      alertDialog({ title: 'Limit not saved', message: errText(e), tone: 'danger' });
    } finally { setBusy(false); }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-slate-900">{ward.name}</p>
          <p className="text-xs text-slate-500">Tuckshop balance</p>
          <p className={`text-2xl font-black ${Number(ward.canteen_balance) < 0 ? 'text-rose-600' : 'text-slate-900'}`}>{naira(ward.canteen_balance)}</p>
        </div>
        <Link href={`/dashboard/parent/wallet/transfer?student=${ward.id}&wallet=canteen`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold whitespace-nowrap">
          <Plus className="h-3.5 w-3.5" /> Top up
        </Link>
      </div>

      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Spent today</span>
          <span className="font-semibold text-slate-700">{naira(spent)}{current > 0 ? ` of ${naira(current)}` : ''}</span>
        </div>
        {current > 0 && (
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full ${pct >= 100 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5 flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5" /> Daily spending limit (₦)</label>
        <div className="flex gap-2">
          <input type="number" min="0" inputMode="decimal" value={limit} onChange={e => setLimit(e.target.value)} placeholder="No limit"
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none" />
          <button onClick={save} disabled={busy || !dirty}
            className="px-4 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-40 flex items-center gap-1.5">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
          </button>
        </div>
        <p className="text-[11px] text-slate-400 mt-1">Leave empty or 0 for no limit. The school may also have its own limit.</p>
      </div>
    </div>
  );
}
