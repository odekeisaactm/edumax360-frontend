'use client';

/**
 * Online store orders for the shop.
 *  - Scan the parent's QR (a USB/Bluetooth scanner types it) or type the code
 *    to pull up the order, then "Hand over" to mark it collected.
 *  - "Being prepared" (store set to staff-mark-ready) and "Awaiting stock"
 *    (pre-order / keep-taking-orders) wait until staff mark them ready.
 *  - Managers can cancel (refunds the child's canteen wallet and restocks).
 * Shop attendants only see their own shop; managers see all shops.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { inventoryLocationAPI } from '@/lib/api';
import {
  storeAdminAPI, naira, PART_STATUS_STYLE, type StaffStorePart, type StorePartStatus,
} from '@/lib/store.service';
import {
  ShoppingBag, ScanLine, Loader2, X, CheckCircle2, PackageCheck, XCircle, Search, RefreshCw, Store, AlertCircle, Clock,
} from 'lucide-react';

const TABS: { key: StorePartStatus | ''; label: string }[] = [
  { key: 'ready', label: 'Ready for pickup' },
  { key: 'preparing', label: 'Being prepared' },
  { key: 'awaiting_stock', label: 'Awaiting stock' },
  { key: 'collected', label: 'Collected' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: '', label: 'All' },
];

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Something went wrong.';
}
const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export default function OnlineOrdersPage() {
  const { user, hasPermission } = useAuth();
  const canManage = !!user?.is_superuser || hasPermission('inventory.manage_store_orders');

  const [tab, setTab] = useState<StorePartStatus | ''>('ready');
  const [parts, setParts] = useState<StaffStorePart[]>([]);
  const [count, setCount] = useState(0);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [shops, setShops] = useState<{ id: number; name: string }[]>([]);
  const [shop, setShop] = useState('');
  const [search, setSearch] = useState('');
  const [searchDeb, setSearchDeb] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StaffStorePart | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [code, setCode] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const say = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const t = setTimeout(() => setSearchDeb(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); }, [tab, shop, searchDeb]);

  useEffect(() => {
    if (!canManage) return;
    inventoryLocationAPI.list().then((r: any) => {
      const list = Array.isArray(r) ? r : r?.results ?? [];
      setShops(list.filter((l: any) => l.location_type === 'shop' && ['online', 'both'].includes(l.sales_channel)));
    }).catch(() => {});
  }, [canManage]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params: Record<string, any> = { page, page_size: 25 };
      if (tab) params.status = tab;
      if (shop) params.location = shop;
      if (searchDeb) params.search = searchDeb;
      const [res, sum] = await Promise.all([storeAdminAPI.parts(params), storeAdminAPI.summary()]);
      setParts(res.results || []);
      setCount(res.count || 0);
      setSummary(sum || {});
    } catch (e) {
      say('err', errText(e));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tab, shop, searchDeb, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [load]);

  const lookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = code.trim();
    if (!c) return;
    setBusy(true);
    try {
      const p = await storeAdminAPI.lookup(c);
      setSelected(p);
      setCode('');
    } catch (err) {
      say('err', errText(err));
      codeRef.current?.select();
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: () => Promise<StaffStorePart>, okText: string) => {
    setBusy(true);
    try {
      const p = await fn();
      setSelected(p);
      say('ok', okText);
      load(true);
    } catch (err) {
      say('err', errText(err));
    } finally {
      setBusy(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / 25));

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-16">
      {toast && (
        <div className={`fixed top-4 right-4 z-[120] flex items-start gap-2 px-4 py-3 rounded-xl shadow-lg border max-w-sm text-sm ${toast.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />} {toast.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-4 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200">
            <ShoppingBag className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Online Orders</h1>
            <p className="text-xs sm:text-sm text-slate-500">Scan the parent&apos;s QR or type the pickup code to hand over an order.</p>
          </div>
        </div>
        <form onSubmit={lookup} className="flex gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-80">
            <ScanLine className="h-4 w-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input ref={codeRef} value={code} onChange={e => setCode(e.target.value.toUpperCase())} autoFocus
              placeholder="Scan QR or type pickup code"
              className="w-full bg-white border-2 border-indigo-200 rounded-xl pl-9 pr-3 py-2.5 text-sm font-mono tracking-widest outline-none focus:border-indigo-500" />
          </div>
          <button type="submit" disabled={busy || !code.trim()}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 disabled:opacity-50">Find</button>
        </form>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
        {TABS.map(t => (
          <button key={t.key || 'all'} onClick={() => setTab(t.key)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-2 ${
              tab === t.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
            {t.label}
            {t.key && summary[t.key] ? <span className={`text-[11px] px-1.5 rounded-full ${tab === t.key ? 'bg-white/20' : 'bg-slate-100'}`}>{summary[t.key]}</span> : null}
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student, parent, order ref or code"
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        {canManage && shops.length > 1 && (
          <select value={shop} onChange={e => setShop(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">All shops</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <button onClick={() => load()} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-indigo-500" /></div>
        ) : parts.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-16">No orders here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3">Student</th>
                  <th className="text-left px-4 py-3">Items</th>
                  <th className="text-left px-4 py-3">Shop</th>
                  <th className="text-right px-4 py-3">Amount</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {parts.map(p => (
                  <tr key={p.id} onClick={() => setSelected(p)} className="hover:bg-indigo-50/30 cursor-pointer">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{p.student_name}</p>
                      <p className="text-xs text-slate-400">{p.student_class || ''} · {p.order_reference}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[260px] truncate">
                      {p.items.map(i => `${i.item_name} ×${Number(i.quantity)}`).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.location_name}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{naira(p.subtotal)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${PART_STATUS_STYLE[p.status]}`}>{p.status_display}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{fmt(p.paid_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm">
            <span className="text-slate-500">Page {page} of {totalPages} · {count} orders</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Previous</button>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Order panel */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/40" onClick={() => { setSelected(null); setShowCancel(false); }}>
          <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[440px] bg-white shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-400">{selected.order_reference}</p>
                <h3 className="text-lg font-bold text-slate-900">{selected.student_name}</h3>
                <p className="text-xs text-slate-500">{selected.student_class || ''}{selected.parent_name ? ` · Parent: ${selected.parent_name}` : ''}</p>
              </div>
              <button onClick={() => { setSelected(null); setShowCancel(false); }} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${PART_STATUS_STYLE[selected.status]}`}>{selected.status_display}</span>
                <span className="text-xs text-slate-500 flex items-center gap-1"><Store className="h-3.5 w-3.5" /> {selected.location_name}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] text-slate-500 uppercase tracking-wide">Pickup code</p>
                <p className="font-mono text-xl font-black tracking-[0.3em] text-slate-900">{selected.pickup_code}</p>
              </div>
              <div className="space-y-2">
                {selected.items.map(i => (
                  <div key={i.id} className="flex justify-between text-sm border-b border-slate-50 pb-2">
                    <span className="text-slate-700">{i.item_name} <b>× {Number(i.quantity)}</b></span>
                    <span className="font-semibold">{naira(i.line_total)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-bold"><span>Total</span><span>{naira(selected.subtotal)}</span></div>
                <p className="text-xs text-slate-500">Paid {fmt(selected.paid_at)} · {selected.payment_method === 'wallet' ? 'Canteen wallet' : 'Online payment'}</p>
              </div>
              {selected.status === 'collected' && (
                <p className="text-sm text-blue-700 bg-blue-50 rounded-xl px-3 py-2">Collected {fmt(selected.collected_at)}{selected.collected_by_name ? ` · handed over by ${selected.collected_by_name}` : ''}.</p>
              )}
              {selected.status === 'cancelled' && (
                <p className="text-sm text-rose-700 bg-rose-50 rounded-xl px-3 py-2">Cancelled: {selected.cancel_reason}. {parseFloat(selected.refunded_amount) > 0 ? `${naira(selected.refunded_amount)} refunded to wallet.` : ''}</p>
              )}
              {selected.status === 'awaiting_stock' && (
                <p className="text-sm text-amber-800 bg-amber-50 rounded-xl px-3 py-2 flex items-start gap-2"><Clock className="h-4 w-4 mt-0.5" /> Paid, waiting for stock. Stock in the items at this shop, then mark it ready — the parent is emailed with the pickup QR.</p>
              )}
              {selected.status === 'preparing' && (
                <p className="text-sm text-sky-800 bg-sky-50 rounded-xl px-3 py-2 flex items-start gap-2"><Clock className="h-4 w-4 mt-0.5" /> Paid and in stock. Pack it, then mark it ready — the parent is emailed with the pickup QR.</p>
              )}
              {showCancel && (
                <div className="space-y-2">
                  <input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Reason for cancelling (required)"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-rose-400" />
                  <p className="text-xs text-slate-500">The amount goes back to the child&apos;s canteen wallet and the stock returns to the shop.</p>
                </div>
              )}
            </div>
            <div className="border-t border-slate-100 p-4 space-y-2">
              {selected.status === 'ready' && !showCancel && (
                <button disabled={busy} onClick={() => act(() => storeAdminAPI.collect(selected.id), 'Order handed over')}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />} Hand over (mark collected)
                </button>
              )}
              {(selected.status === 'awaiting_stock' || selected.status === 'preparing') && !showCancel && (
                <button disabled={busy} onClick={() => act(() => storeAdminAPI.markReady(selected.id), 'Marked ready — parent notified')}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Mark ready for pickup
                </button>
              )}
              {canManage && ['ready', 'preparing', 'awaiting_stock'].includes(selected.status) && (
                showCancel ? (
                  <div className="flex gap-2">
                    <button onClick={() => setShowCancel(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600">Back</button>
                    <button disabled={busy || !cancelReason.trim()}
                      onClick={() => act(() => storeAdminAPI.cancel(selected.id, cancelReason.trim()), 'Cancelled and refunded to wallet').then(() => { setShowCancel(false); setCancelReason(''); })}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50">Cancel &amp; refund</button>
                  </div>
                ) : (
                  <button onClick={() => setShowCancel(true)} className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 text-sm font-semibold hover:bg-rose-50 flex items-center justify-center gap-2">
                    <XCircle className="h-4 w-4" /> Cancel this order
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
