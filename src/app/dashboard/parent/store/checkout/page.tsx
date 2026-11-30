'use client';

/**
 * Store checkout: review the cart (grouped by pickup shop), choose online
 * payment or the child's canteen wallet, pay once.
 */
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWard, wardFirstName, wardFullName } from '@/context/WardContext';
import { useAuth } from '@/context/AuthContext';
import { storeAPI, naira, type StoreSettings } from '@/lib/store.service';
import { useStoreCart, moveCart } from '@/components/store/useStoreCart';
import { loadGatewayScripts, openGatewayCheckout } from '@/components/store/gateway';
import { ArrowLeft, CreditCard, Wallet, Store, Loader2, AlertCircle, ShieldCheck, Package } from 'lucide-react';

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.response?.data?.detail || e?.message || 'Something went wrong.';
}

export default function StoreCheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedWard, wards, setSelectedWard } = useWard();
  // Ordering for the wrong child? Switch here: the cart moves with the order.
  const switchChild = (id: number) => {
    const next = wards.find(w => w.id === id);
    if (!next || !selectedWard || next.id === selectedWard.id) return;
    moveCart(selectedWard.id, next.id);
    setSelectedWard(next);
  };
  const cart = useStoreCart(selectedWard?.id);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [method, setMethod] = useState<'online' | 'wallet'>('online');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadGatewayScripts(); }, []);
  useEffect(() => { if (user?.email && !email) setEmail(user.email); }, [user?.email]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { storeAPI.catalogue().then(c => setSettings(c.settings)).catch(() => {}); }, []);
  useEffect(() => {
    if (!selectedWard) return;
    storeAPI.wallet(selectedWard.id).then(w => setBalance(parseFloat(w.canteen_balance))).catch(() => setBalance(null));
  }, [selectedWard]);

  const groups = useMemo(() => {
    const g: Record<string, { shop: string; total: number; lines: typeof cart.lines }> = {};
    cart.lines.forEach(l => {
      const k = l.shop_name || 'Shop';
      g[k] ||= { shop: k, total: 0, lines: [] };
      g[k].lines.push(l);
      g[k].total += l.price * l.quantity;
    });
    return Object.values(g);
  }, [cart.lines]);

  const walletOk = balance !== null && balance >= cart.total;
  const allowWallet = settings?.allow_wallet !== false;

  const goToOrder = (id: number) => {
    cart.clear();
    router.push(`/dashboard/parent/store/orders?order=${id}`);
  };

  const placeOrder = async () => {
    if (!selectedWard) return;
    setError(null);
    if (method === 'online' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address for the payment receipt.');
      return;
    }
    setBusy(true);
    try {
      setStatus('Placing your order…');
      const order = await storeAPI.placeOrder({
        student: selectedWard.id, payment_method: method,
        lines: cart.lines.map(l => ({ item_id: l.item_id, quantity: l.quantity, location_id: l.location_id })),
        email: method === 'online' ? email.trim() : undefined,
      });
      if (method === 'wallet') {
        goToOrder(order.id);
        return;
      }
      setStatus('Opening secure payment…');
      const res = await storeAPI.startPayment(order, email.trim());
      cart.clear();   // the order now holds the items; unpaid orders can be paid from My Orders
      openGatewayCheckout(res, parseFloat(order.total_amount), email.trim(),
        async (ref) => {
          setStatus('Confirming your payment…');
          try { await storeAPI.verifyPayment(ref); } catch { /* webhook will confirm it */ }
          router.push(`/dashboard/parent/store/orders?order=${order.id}`);
        },
        () => {
          setBusy(false);
          setStatus(null);
          router.push(`/dashboard/parent/store/orders?order=${order.id}`);
        });
    } catch (e) {
      setError(errText(e));
      setBusy(false);
      setStatus(null);
    }
  };

  if (!selectedWard) {
    return <div className="max-w-lg mx-auto mt-16 text-center text-sm text-slate-500">Select a child at the top of the page to check out.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 pb-16">
      <div className="flex items-center gap-3 py-4 sm:py-6">
        <Link href="/dashboard/parent/store" className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Checkout</h1>
          {wards.length > 1 ? (
            <label className="mt-1 inline-flex items-center gap-2 text-xs sm:text-sm text-slate-500">
              Ordering for
              <select value={selectedWard.id} onChange={e => switchChild(Number(e.target.value))}
                className="px-2.5 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-800 font-semibold rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                {wards.map(w => (
                  <option key={w.id} value={w.id}>
                    {wardFullName(w)}{w.current_class_name ? ` (${w.current_class_name})` : ''}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-xs sm:text-sm text-slate-500">Order for {wardFullName(selectedWard)}</p>
          )}
        </div>
      </div>

      {cart.lines.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-10 text-center">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Your cart is empty.</p>
          <Link href="/dashboard/parent/store" className="inline-block mt-3 text-sm font-semibold text-indigo-600 hover:underline">Go to the store</Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_360px] gap-5">
          <div className="space-y-4">
            {groups.map(g => (
              <div key={g.shop} className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-700 flex items-center gap-2"><Store className="h-4 w-4" /> Collect at {g.shop}</p>
                  <p className="text-sm font-bold text-slate-900">{naira(g.total)}</p>
                </div>
                <div className="divide-y divide-slate-50">
                  {g.lines.map(l => (
                    <div key={`${l.item_id}-${l.location_id ?? ''}`} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-12 h-12 rounded-lg bg-slate-50 overflow-hidden shrink-0">
                        {l.image
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={l.image} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center"><Package className="h-5 w-5 text-slate-300" /></div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{l.name}</p>
                        <p className="text-xs text-slate-500">{l.label ? `${l.label} · ` : ''}{l.quantity} × {naira(l.price)}</p>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{naira(l.price * l.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {groups.length > 1 && (
              <p className="text-xs text-slate-500 px-1">You pay once. After payment you get a separate pickup code (QR) for each shop.</p>
            )}
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-5 h-fit lg:sticky lg:top-4 space-y-4">
            <div className="flex justify-between items-baseline">
              <span className="text-sm text-slate-500">Total</span>
              <span className="text-2xl font-black text-slate-900">{naira(cart.total)}</span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Pay with</p>
              <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer ${method === 'online' ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-100'}`}>
                <input type="radio" className="sr-only" checked={method === 'online'} onChange={() => setMethod('online')} />
                <CreditCard className="h-5 w-5 text-indigo-600" />
                <div><p className="text-sm font-semibold text-slate-800">Card / Bank transfer</p><p className="text-xs text-slate-500">Secure online payment</p></div>
              </label>
              {allowWallet && (
                <label className={`flex items-center gap-3 p-3 rounded-xl border-2 ${walletOk ? 'cursor-pointer' : 'opacity-60'} ${method === 'wallet' ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-100'}`}>
                  <input type="radio" className="sr-only" disabled={!walletOk} checked={method === 'wallet'} onChange={() => setMethod('wallet')} />
                  <Wallet className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{wardFirstName(selectedWard)}&apos;s canteen wallet</p>
                    <p className="text-xs text-slate-500">
                      {balance === null ? 'Balance unavailable' : `Balance ${naira(balance)}${walletOk ? '' : ' — not enough'}`}
                    </p>
                  </div>
                </label>
              )}
            </div>

            {method === 'online' && (
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Receipt email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="you@example.com"
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-100 px-3 py-2.5 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {error}
              </div>
            )}

            <button onClick={placeOrder} disabled={busy}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
              {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> {status || 'Please wait…'}</> : (method === 'wallet' ? `Pay ${naira(cart.total)} from wallet` : `Pay ${naira(cart.total)}`)}
            </button>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" />
              {settings ? `Unpaid orders are cancelled after ${settings.order_expiry_minutes} minutes.` : 'Payments are processed securely.'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
