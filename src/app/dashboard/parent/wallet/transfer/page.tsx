'use client';

/**
 * Transfer to Ward — move money from the parent's wallet to a child's
 * tuckshop or fee wallet, or back to the parent's wallet.
 * Opens pre-filled from ?student=<id>&wallet=canteen (Tuckshop Wallet page).
 */
import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { parentWalletAPI, naira, errText, type ParentWalletSummary } from '@/lib/parentWallet.service';
import { alertDialog, confirmDialog } from '@/components/ui/ConfirmDialog';
import { ArrowRightLeft, Loader2, Wallet, UtensilsCrossed, GraduationCap, ArrowDown, ArrowUp } from 'lucide-react';

type WalletKind = 'canteen' | 'fee';
type Direction = 'to_ward' | 'from_ward';

export default function TransferToWardPage() {
  return <Suspense fallback={null}><TransferToWard /></Suspense>;
}

function TransferToWard() {
  const params = useSearchParams();
  const [data, setData] = useState<ParentWalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<number | null>(null);
  const [wallet, setWallet] = useState<WalletKind>((params.get('wallet') as WalletKind) === 'fee' ? 'fee' : 'canteen');
  const [direction, setDirection] = useState<Direction>('to_ward');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await parentWalletAPI.summary();
      setData(s);
      setStudent(prev => prev ?? (Number(params.get('student')) || s.wards[0]?.id || null));
    } catch (e) {
      alertDialog({ title: 'Could not load wallets', message: errText(e), tone: 'danger' });
    } finally { setLoading(false); }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const ward = useMemo(() => data?.wards.find(w => w.id === student) || null, [data, student]);
  const wardBalance = ward ? Number(wallet === 'canteen' ? ward.canteen_balance : ward.fee_balance) : 0;
  const myBalance = Number(data?.balance || 0);
  const walletName = wallet === 'canteen' ? 'tuckshop' : 'fee';
  const available = direction === 'to_ward' ? myBalance : Math.max(0, wardBalance);

  const submit = async () => {
    const n = Number(amount);
    if (!ward) return;
    if (!n || n <= 0) return alertDialog({ title: 'Enter an amount', message: 'Enter how much to move.' });
    if (n > available) {
      return alertDialog({
        title: 'Not enough money',
        message: direction === 'to_ward'
          ? `Your wallet has ${naira(myBalance)}. Add money to your wallet first.`
          : `${ward.name}'s ${walletName} wallet has ${naira(wardBalance)}.`,
      });
    }
    const ok = await confirmDialog({
      title: direction === 'to_ward' ? `Send ${naira(n)} to ${ward.name}?` : `Move ${naira(n)} back to your wallet?`,
      message: direction === 'to_ward'
        ? `It goes into ${ward.name}'s ${walletName} wallet.`
        : `It comes out of ${ward.name}'s ${walletName} wallet into your own wallet.`,
      confirmText: direction === 'to_ward' ? 'Send' : 'Move back',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await parentWalletAPI.transfer({ student: ward.id, wallet, amount: n, direction });
      setAmount('');
      await load();
      alertDialog({ title: r.message || 'Done', message: `Your wallet now has ${naira(r.data.balance)}.`, tone: 'success' });
    } catch (e) {
      alertDialog({ title: 'Transfer not completed', message: errText(e), tone: 'danger' });
    } finally { setBusy(false); }
  };

  if (loading && !data) {
    return <div className="min-h-[50vh] flex items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-indigo-500" /></div>;
  }

  const seg = (on: boolean) => `flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 border transition-colors ${
    on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'}`;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center"><ArrowRightLeft className="h-4 w-4 text-white" /></div>
        <div className="flex-1">
          <h1 className="text-base sm:text-lg font-black text-slate-900">Transfer to Ward</h1>
          <p className="text-[11px] text-slate-500">Move money between your wallet and your children&apos;s wallets.</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase font-bold text-slate-400">My wallet</p>
          <p className="text-base font-black text-slate-900">{naira(myBalance)}</p>
        </div>
      </div>

      {data && data.wards.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-10">No active children are linked to your account.</p>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex gap-2">
            <button className={seg(direction === 'to_ward')} onClick={() => setDirection('to_ward')}><ArrowDown className="h-4 w-4" /> To my ward</button>
            <button className={seg(direction === 'from_ward')} onClick={() => setDirection('from_ward')}><ArrowUp className="h-4 w-4" /> Back to me</button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Child</label>
            <select value={student ?? ''} onChange={e => setStudent(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none">
              {data?.wards.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Which wallet</label>
            <div className="flex gap-2">
              <button className={seg(wallet === 'canteen')} onClick={() => setWallet('canteen')}><UtensilsCrossed className="h-4 w-4" /> Tuckshop</button>
              <button className={seg(wallet === 'fee')} onClick={() => setWallet('fee')}><GraduationCap className="h-4 w-4" /> School fees</button>
            </div>
            {ward && <p className="text-xs text-slate-500 mt-1.5">{ward.name}&apos;s {walletName} wallet: <b>{naira(wardBalance)}</b></p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Amount (₦)</label>
            <input type="number" min="1" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"
              className="w-full px-3.5 py-2.5 text-lg font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
            <p className="text-xs text-slate-500 mt-1.5">Available: {naira(available)}</p>
          </div>

          <button onClick={submit} disabled={busy || !ward}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRightLeft className="h-4 w-4" />}
            {direction === 'to_ward' ? 'Send to my ward' : 'Move back to my wallet'}
          </button>

          {myBalance <= 0 && direction === 'to_ward' && (
            <p className="text-xs text-center text-slate-500">Your wallet is empty. <Link href="/dashboard/parent/wallet/my-wallet" className="font-bold text-indigo-600 underline">Fund My Wallet</Link></p>
          )}
        </div>
      )}

      <p className="text-xs text-slate-400 text-center flex items-center justify-center gap-1.5"><Wallet className="h-3.5 w-3.5" /> No charges: the money stays with the school.</p>
    </div>
  );
}
