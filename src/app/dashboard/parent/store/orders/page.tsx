'use client';

/**
 * My store orders: status per shop with the pickup QR / code to show at the
 * shop. Unpaid orders can be paid (again) or cancelled here.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useWard, wardFirstName } from '@/context/WardContext';
import { useAuth } from '@/context/AuthContext';
import {
  storeAPI, naira, PART_STATUS_STYLE, type StoreOrder,
} from '@/lib/store.service';
import PickupQr from '@/components/store/PickupQr';
import { loadGatewayScripts, openGatewayCheckout } from '@/components/store/gateway';
import {
  ArrowLeft, Loader2, ReceiptText, Store, ChevronDown, ChevronUp, CreditCard, XCircle, RefreshCw, AlertCircle, CheckCircle2,
} from 'lucide-react';

const ORDER_STATUS_STYLE: Record<string, string> = {
  pending_payment: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-rose-100 text-rose-700',
  expired: 'bg-slate-100 text-slate-600',
};

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.detail || e?.message || 'Something went wrong.';
}
const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

function OrdersContent() {
  const params = useSearchParams();
  const focusId = Number(params.get('order')) || null;
  const { selectedWard } = useWard();
  const { user } = useAuth();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(focusId);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => { loadGatewayScripts(); }, []);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await storeAPI.orders({ student: selectedWard?.id, page_size: 50 });
      setOrders(res.results || []);
    } catch (e) {
      setNotice({ type: 'err', text: errText(e) });
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedWard?.id]);

  useEffect(() => { load(); }, [load]);

  // Keep fresh while an order is waiting for payment confirmation / pickup
  useEffect(() => {
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [load]);

  const payNow = async (o: StoreOrder) => {
    setBusyId(o.id);
    setNotice(null);
    try {
      const res = await storeAPI.startPayment(o, user?.email || undefined);
      openGatewayCheckout(res, parseFloat(o.total_amount), user?.email || '',
        async (ref) => {
          try { await storeAPI.verifyPayment(ref); } catch { /* webhook will confirm */ }
          setNotice({ type: 'ok', text: 'Payment received. Your pickup codes are below.' });
          setBusyId(null);
          load(true);
        },
        () => setBusyId(null));
    } catch (e) {
      setNotice({ type: 'err', text: errText(e) });
      setBusyId(null);
    }
  };

  const checkPayment = async (o: StoreOrder) => {
    setBusyId(o.id);
    try {
      await storeAPI.verifyPayment(o.reference);
      setNotice({ type: 'ok', text: 'Payment confirmed.' });
    } catch (e) {
      setNotice({ type: 'err', text: errText(e) });
    } finally {
      setBusyId(null);
      load(true);
    }
  };

  // Cancel asks in a proper dialog (not the browser's plain confirm box).
  const [toCancel, setToCancel] = useState<StoreOrder | null>(null);
  const cancel = (o: StoreOrder) => setToCancel(o);
  const confirmCancel = async () => {
    const o = toCancel;
    if (!o) return;
    setBusyId(o.id);
    try {
      await storeAPI.cancel(o.id);
      setToCancel(null);
      setNotice({ type: 'ok', text: `Order ${o.reference} cancelled.` });
      load(true);
    } catch (e) {
      setToCancel(null);
      setNotice({ type: 'err', text: errText(e) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 pb-16">
      {toCancel && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => busyId === null && setToCancel(null)}>
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 flex items-center justify-center mb-3">
                <XCircle className="h-7 w-7 text-rose-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Cancel this order?</h3>
              <p className="text-sm text-slate-500 mt-1">
                Order <span className="font-semibold text-slate-700">{toCancel.reference}</span> ({naira(toCancel.total_amount)}) has not been paid.
                Cancelling removes it; you can order again any time.
              </p>
            </div>
            <div className="flex gap-2 p-4 bg-slate-50 border-t border-slate-100">
              <button onClick={() => setToCancel(null)} disabled={busyId !== null}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">
                Keep order
              </button>
              <button onClick={confirmCancel} disabled={busyId !== null}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
                {busyId !== null && <Loader2 className="h-4 w-4 animate-spin" />} Cancel order
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 py-4 sm:py-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/parent/store" className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /></Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">My Orders</h1>
            <p className="text-xs sm:text-sm text-slate-500">{selectedWard ? `Orders for ${wardFirstName(selectedWard)}` : 'Store orders'}</p>
          </div>
        </div>
        <button onClick={() => load()} className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
      </div>

      {notice && (
        <div className={`mb-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
          {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />} {notice.text}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-indigo-500" /></div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-10 text-center">
          <ReceiptText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No orders yet.</p>
          <Link href="/dashboard/parent/store" className="inline-block mt-3 text-sm font-semibold text-indigo-600 hover:underline">Go to the store</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(o => {
            const open = openId === o.id;
            return (
              <div key={o.id} className={`bg-white border rounded-2xl overflow-hidden ${focusId === o.id ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-100'}`}>
                <button onClick={() => setOpenId(open ? null : o.id)} className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{o.reference}</p>
                    <p className="text-xs text-slate-500">{fmt(o.created_at)} · {o.student_name} · {o.payment_method_display}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${ORDER_STATUS_STYLE[o.status] || ''}`}>{o.status_display}</span>
                    <span className="text-sm font-black text-slate-900">{naira(o.total_amount)}</span>
                    {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                  </div>
                </button>

                {open && (
                  <div className="border-t border-slate-100 p-4 space-y-4">
                    {o.status === 'pending_payment' && (
                      <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                        <p className="text-sm text-amber-900">This order is not paid yet{o.expires_at ? ` — it is cancelled at ${fmt(o.expires_at)} if unpaid` : ''}.</p>
                        <div className="flex gap-2">
                          <button onClick={() => checkPayment(o)} disabled={busyId === o.id}
                            className="px-3 py-2 rounded-lg border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 disabled:opacity-50">I already paid</button>
                          <button onClick={() => payNow(o)} disabled={busyId === o.id}
                            className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1.5">
                            {busyId === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />} Pay now
                          </button>
                          <button onClick={() => cancel(o)} disabled={busyId === o.id}
                            className="px-3 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 disabled:opacity-50 flex items-center gap-1.5">
                            <XCircle className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {o.parts.map(p => {
                      const showQr = p.status === 'ready' || p.status === 'awaiting_stock' || p.status === 'preparing';
                      return (
                        <div key={p.id} className="rounded-xl border border-slate-100 overflow-hidden">
                          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50">
                            <p className="text-sm font-bold text-slate-700 flex items-center gap-2"><Store className="h-4 w-4" /> {p.location_name}</p>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${PART_STATUS_STYLE[p.status]}`}>{p.status_display}</span>
                          </div>
                          <div className="p-4 grid sm:grid-cols-[1fr_auto] gap-4 items-start">
                            <div className="space-y-1.5">
                              {p.items.map(it => (
                                <div key={it.id} className="flex justify-between text-sm">
                                  <span className="text-slate-700">{it.item_name} × {Number(it.quantity)}</span>
                                  <span className="font-semibold text-slate-900">{naira(it.line_total)}</span>
                                </div>
                              ))}
                              <div className="flex justify-between text-sm pt-1.5 border-t border-slate-100"><span className="text-slate-500">Subtotal</span><span className="font-bold">{naira(p.subtotal)}</span></div>
                              {p.status === 'ready' && <p className="text-xs text-emerald-700 font-semibold pt-1">Show this code at {p.location_name} to collect.</p>}
                              {(p.status === 'awaiting_stock' || p.status === 'preparing') && <p className="text-xs text-amber-700 font-semibold pt-1">Paid — we are preparing it. You will be notified when it is ready for pickup.</p>}
                              {p.status === 'collected' && <p className="text-xs text-blue-700 pt-1">Collected {fmt(p.collected_at)}.</p>}
                              {p.status === 'cancelled' && (
                                <p className="text-xs text-rose-700 pt-1">Cancelled{p.cancel_reason ? `: ${p.cancel_reason}` : ''}.
                                  {parseFloat(p.refunded_amount) > 0 ? ` ${naira(p.refunded_amount)} refunded to the canteen wallet.` : ''}</p>
                              )}
                            </div>
                            {showQr && <PickupQr code={p.pickup_code} kind={o.pickup_code_type || 'qr'} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function StoreOrdersPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="h-7 w-7 animate-spin text-indigo-500" /></div>}>
      <OrdersContent />
    </Suspense>
  );
}
