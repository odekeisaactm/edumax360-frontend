'use client';

/**
 * Fund My Wallet — the parent's own wallet.
 * Online payment only (Paystack / Flutterwave). From here the parent sends money
 * to a ward's tuckshop or fee wallet (Transfer to Ward). Bank-transfer deposits
 * still go straight to a ward via "Fund Ward Wallet".
 */
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { gatewayAPI, onlinePaymentAPI } from '@/lib/api';
import { parentWalletAPI, naira, errText, type ParentWalletMovement } from '@/lib/parentWallet.service';
import { useGatewayCheckout } from '@/lib/useGatewayCheckout';
import { alertDialog } from '@/components/ui/ConfirmDialog';
import {
  Wallet, Loader2, CreditCard, ArrowRightLeft, Info, ArrowDownLeft, ArrowUpRight, RefreshCw, Landmark,
} from 'lucide-react';

const QUICK = [2000, 5000, 10000, 20000];

export default function MyWalletPage() {
  const { user } = useAuth();
  const checkout = useGatewayCheckout();
  const [balance, setBalance] = useState<string>('0');
  const [rows, setRows] = useState<ParentWalletMovement[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [hasGateway, setHasGateway] = useState<boolean | null>(null);
  const [amount, setAmount] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const [s, h] = await Promise.all([parentWalletAPI.summary(), parentWalletAPI.history(p)]);
      setBalance(s.balance); setRows(h.rows); setCount(h.count); setPage(p);
    } catch (e) {
      alertDialog({ title: 'Could not load your wallet', message: errText(e), tone: 'danger' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(1); }, [load]);
  useEffect(() => { if (user?.email) setEmail(user.email); }, [user?.email]);
  useEffect(() => {
    gatewayAPI.list().then(g => setHasGateway(Array.isArray(g) && g.some((x: any) => x.is_active))).catch(() => setHasGateway(false));
  }, []);

  const pay = async () => {
    const n = Number(amount);
    if (!n || n <= 0) return alertDialog({ title: 'Enter an amount', message: 'Enter how much to add to your wallet.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return alertDialog({ title: 'Email needed', message: 'The payment gateway needs a valid email for your receipt.' });
    setBusy(true);
    try {
      const funding = await parentWalletAPI.startFunding(n);
      const gw = await onlinePaymentAPI.initiate({ payment_type: 'parent_funding', payment_id: funding.id, amount: n, email: email.trim() });
      const result = await checkout(gw, n, email.trim());
      if (result === 'paid') {
        setAmount('');
        await load(1);
        alertDialog({ title: 'Wallet funded', message: `${naira(n)} was added to your wallet.`, tone: 'success' });
      } else if (result === 'cancelled') {
        alertDialog({ title: 'Payment cancelled', message: 'Nothing was charged. You can try again any time.' });
      }
    } catch (e) {
      alertDialog({ title: 'Payment not completed', message: errText(e), tone: 'danger' });
    } finally { setBusy(false); }
  };

  const pages = Math.max(1, Math.ceil(count / 25));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 space-y-4">
      {/* Balance */}
      <div className="rounded-2xl p-5 sm:p-6 text-white shadow-lg bg-gradient-to-br from-indigo-600 to-violet-600">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100 flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5" /> My wallet</p>
            <p className="text-3xl sm:text-4xl font-black mt-1">{loading ? '…' : naira(balance)}</p>
            <p className="text-xs text-indigo-100 mt-1">Send it to any of your children&apos;s tuckshop or fee wallets when they need it.</p>
          </div>
          <button onClick={() => load(page)} className="p-2 rounded-xl bg-white/15 hover:bg-white/25" title="Refresh"><RefreshCw className="h-4 w-4" /></button>
        </div>
        <Link href="/dashboard/parent/wallet/transfer"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 text-sm font-bold hover:bg-indigo-50">
          <ArrowRightLeft className="h-4 w-4" /> Transfer to Ward
        </Link>
      </div>

      {/* Fund */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><CreditCard className="h-4 w-4 text-indigo-600" /> Add money to my wallet</h2>
          <div className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2.5 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Online payment only. Paying by bank transfer? Use{' '}
              <Link href="/dashboard/parent/wallet/fund" className="font-bold underline">Fund Ward Wallet</Link> instead.</span>
          </div>
        </div>

        {hasGateway === false ? (
          <p className="text-sm text-slate-500 flex items-center gap-2"><Landmark className="h-4 w-4" /> Online payment is not set up by the school yet.</p>
        ) : (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Amount (₦)</label>
              <input type="number" min="1" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"
                className="w-full px-3.5 py-2.5 text-lg font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
              <div className="flex flex-wrap gap-2 mt-2">
                {QUICK.map(q => (
                  <button key={q} type="button" onClick={() => setAmount(String(q))}
                    className="px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:border-indigo-300">{naira(q)}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Email for the receipt</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <button onClick={pay} disabled={busy || hasGateway === null}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Pay {amount ? naira(amount) : ''} online
            </button>
          </>
        )}
      </div>

      {/* History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-sm text-slate-800">My wallet history</div>
        {loading ? (
          <div className="py-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-indigo-500" /></div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No movements yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(r => {
              const credit = r.type === 'funding' || r.type === 'from_ward';
              return (
                <li key={r.id} className="px-5 py-3 flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${credit ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>
                    {credit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{r.reason || r.type_display}</p>
                    <p className="text-[11px] text-slate-400">{new Date(r.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${credit ? 'text-emerald-600' : 'text-slate-800'}`}>{credit ? '+' : '−'}{naira(r.amount)}</p>
                    <p className="text-[11px] text-slate-400">Bal. {naira(r.balance_after)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-sm">
            <button disabled={page <= 1} onClick={() => load(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Previous</button>
            <span className="text-slate-500">Page {page} of {pages}</span>
            <button disabled={page >= pages} onClick={() => load(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
