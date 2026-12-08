'use client';

/**
 * Portal subscription payment for a family: all unpaid children, one payment.
 *
 * The server says how the school is paid (master admin -> Payment routing):
 * Paystack when it is switched on, otherwise a bank transfer that the platform
 * owner confirms. The amount is the same either way.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Clock, Copy, Loader2, Lock, X } from 'lucide-react';
import { api } from '@/lib/api';

interface Bill {
  token: string;
  settled: boolean;
  method: 'paystack' | 'bank_transfer';
  payer_name: string;
  payer_email: string;
  term: string;
  students: { ref: string; name: string; amount: string }[];
  lines: { label: string; amount: string }[];
  total: string;
  paid: string;
  balance: string;
  account: { bank: string; number: string; name: string } | null;
  transfer: {
    reference: string;
    status: 'waiting' | 'confirmed' | 'partial' | 'not_received';
    email: string;
    amount_expected: string;
    amount_received: string;
    seconds_waiting: number;
  } | null;
}

interface Props {
  /** From the login response that asked for payment. Leave out when already logged in. */
  paymentToken?: string;
  onClose: () => void;
  /** Called when the parent taps Continue after the payment is confirmed. */
  onPaid?: () => void;
}

const WAIT_SECONDS = 60;
const naira = (v: string | number) =>
  `₦${Number(v).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errorOf = (e: any) =>
  e?.response?.data?.detail || (e?.response ? 'Something went wrong. Please try again.' : "Can't reach the server. Check your internet and try again.");

function CopyRow({ label, value, copy, big }: { label: string; value: string; copy: string; big?: boolean }) {
  const [done, setDone] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copy);
    } catch {
      // Older phones, or a page not served over https.
      const el = document.createElement('textarea');
      el.value = copy;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  };
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className={`break-words text-slate-900 ${big ? 'text-2xl font-bold tracking-wider tabular-nums' : 'font-semibold'}`}>{value}</p>
      </div>
      <button type="button" onClick={onCopy} aria-label={`Copy ${label.toLowerCase()}`}
        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${done ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
        {done ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
      </button>
    </div>
  );
}

function Countdown({ left }: { left: number }) {
  const r = 46, round = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto h-32 w-32">
      <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
        <circle cx="54" cy="54" r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
        <circle cx="54" cy="54" r={r} fill="none" stroke="#10b981" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={round} strokeDashoffset={round * (1 - left / WAIT_SECONDS)}
          style={{ transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold tabular-nums text-slate-900" role="timer">{left}</span>
    </div>
  );
}

export default function PaySubscriptionModal({ paymentToken, onClose, onPaid }: Props) {
  const [bill, setBill] = useState<Bill | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [sender, setSender] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);
  const deadline = useRef(0);
  const started = useRef(false);
  const token = useRef(paymentToken);

  const take = useCallback((b: Bill) => {
    token.current = b.token;
    if (!started.current) {
      started.current = true;
      setEmail(b.payer_email);
      setSender(b.payer_name.replace(/^(mr|mrs|miss|ms|dr|alhaji|alhaja|chief|prof|engr|barr)\.?\s+/i, ''));
    }
    if (b.transfer?.status === 'waiting') {
      const remaining = Math.max(WAIT_SECONDS - b.transfer.seconds_waiting, 0);
      deadline.current = Date.now() + remaining * 1000;
      setLeft(remaining);
    }
    setBill(b);
  }, []);

  const load = useCallback(async () => {
    const res = token.current
      ? await api.post('/api/billing/public/bill/', { token: token.current })
      : await api.get('/api/billing/my-bill/');
    take(res.data);
  }, [take]);

  const firstLoad = useCallback(() => {
    setLoadError(null);
    load().catch(e => setLoadError(errorOf(e)));
  }, [load]);
  useEffect(() => { firstLoad(); }, [firstLoad]);

  const waiting = !!bill && !bill.settled && bill.transfer?.status === 'waiting';

  // While we wait: tick every second, and ask the server every few seconds.
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setLeft(Math.max(Math.round((deadline.current - Date.now()) / 1000), 0)), 1000);
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      try { await load(); } catch { /* keep trying */ }
      if (!stopped) timer = setTimeout(poll, Date.now() < deadline.current ? 4000 : 15000);
    };
    timer = setTimeout(poll, 4000);
    return () => { stopped = true; clearInterval(tick); clearTimeout(timer); };
  }, [waiting, load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bill) return;
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Please enter a valid email address. We send your confirmation there.'); return; }
    if (bill.method === 'bank_transfer' && !sender.trim()) { setError('Please enter the name on the account you are paying from.'); return; }
    setBusy(true);
    try {
      if (bill.method === 'paystack') {
        const res = await api.post('/api/billing/public/pay/', { token: bill.token, payment_method: 'paystack', payer_email: email.trim() });
        if (!res.data?.paystack_url) throw new Error();
        window.location.href = res.data.paystack_url;
        return;
      }
      const res = await api.post('/api/billing/public/transfer/', { token: bill.token, email: email.trim(), sender_name: sender.trim() });
      take(res.data);
    } catch (err: any) {
      setError(errorOf(err));
    }
    setBusy(false);
  };

  const partPaid = !!bill && Number(bill.paid) > 0;
  const unavailable = bill?.method === 'bank_transfer' && !bill.account;

  let body: React.ReactNode;
  if (loadError) {
    body = (
      <div className="space-y-4 px-6 py-12 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <p className="text-sm text-slate-600">{loadError}</p>
        <button onClick={firstLoad} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">Try again</button>
      </div>
    );
  } else if (!bill) {
    body = <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>;
  } else if (bill.settled) {
    body = (
      <div className="space-y-3 px-6 py-12 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h3 className="text-xl font-bold text-slate-900">Payment confirmed</h3>
        <p className="text-sm text-slate-500">Thank you. {bill.term} is fully paid and your access is open.</p>
        <button onClick={onPaid || onClose} className="mt-3 w-full rounded-xl bg-emerald-600 py-3.5 font-semibold text-white hover:bg-emerald-700">Continue to the portal</button>
      </div>
    );
  } else if (waiting && bill.transfer) {
    body = left > 0 ? (
      <div className="space-y-4 px-6 py-10 text-center">
        <Countdown left={left} />
        <h3 className="text-lg font-bold text-slate-900">Confirming your transfer of {naira(bill.transfer.amount_expected)}</h3>
        <p className="text-sm text-slate-500">This usually takes about a minute. Please keep this page open.</p>
      </div>
    ) : (
      <div className="space-y-3 px-6 py-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50"><Clock className="h-8 w-8 text-amber-500" /></div>
        <h3 className="text-lg font-bold text-slate-900">Your payment is being processed</h3>
        <p className="text-sm text-slate-500">
          We&apos;ll email <span className="font-semibold text-slate-700">{bill.transfer.email}</span> as soon as it&apos;s confirmed. You can close this page, and there&apos;s no need to pay again.
        </p>
        <p className="text-xs text-slate-400">Reference: <span className="font-mono font-semibold">{bill.transfer.reference}</span></p>
        <button onClick={onClose} className="mt-3 w-full rounded-xl bg-slate-900 py-3.5 font-semibold text-white">Close</button>
      </div>
    );
  } else {
    body = (
      <form onSubmit={submit} noValidate className="space-y-4 px-5 pb-5 pt-4 sm:px-6">
        {bill.transfer?.status === 'partial' && partPaid && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <b>We received {naira(bill.paid)}.</b> Please pay the remaining <b>{naira(bill.balance)}</b> to open your access.
          </div>
        )}
        {bill.transfer?.status === 'not_received' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <b>We couldn&apos;t find your last transfer.</b> If you were debited, check the account name below and tap the button again.
          </div>
        )}

        {bill.method === 'bank_transfer' && !unavailable && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Online payment with Paystack is still being set up. For now, please pay by bank transfer to the account below, then scroll down and tap <b>&ldquo;I have made the payment&rdquo;</b>.
          </p>
        )}

        {unavailable && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">Payment isn&apos;t available right now. Please contact the school.</p>}

        {bill.account && (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            <CopyRow label={`${bill.account.bank} account number`} value={bill.account.number} copy={bill.account.number.replace(/\D/g, '')} big />
            <CopyRow label="Account name" value={bill.account.name} copy={bill.account.name} />
            <CopyRow label="Amount" value={naira(bill.balance)} copy={String(Number(bill.balance))} />
          </div>
        )}

        <div className="rounded-2xl bg-slate-50 p-4 text-sm">
          <p className="mb-2 font-semibold text-slate-700">{bill.term}, {bill.students.length} {bill.students.length === 1 ? 'child' : 'children'}</p>
          {bill.students.map(s => (
            <div key={s.ref} className="flex justify-between gap-3 py-0.5 text-slate-600"><span>{s.name}</span><span className="tabular-nums">{naira(s.amount)}</span></div>
          ))}
          <div className="mt-2 border-t border-slate-200 pt-2">
            {bill.lines.map(l => (
              <div key={l.label} className="flex justify-between gap-3 py-0.5 text-xs text-slate-500"><span>{l.label}</span><span className="tabular-nums">{naira(l.amount)}</span></div>
            ))}
            {partPaid && <div className="flex justify-between gap-3 py-0.5 text-xs font-medium text-emerald-700"><span>Already paid</span><span className="tabular-nums">-{naira(bill.paid)}</span></div>}
            <div className="flex justify-between gap-3 pt-1 font-bold text-slate-900"><span>{partPaid ? 'Left to pay' : 'Total'}</span><span className="tabular-nums">{naira(bill.balance)}</span></div>
          </div>
        </div>

        {!unavailable && (
          <>
            <div>
              <label htmlFor="pay-email" className="mb-1 block text-sm font-medium text-slate-700">Your email <span className="text-red-500">*</span></label>
              <input id="pay-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-emerald-500" />
              <p className="mt-1 text-xs text-slate-400">Your payment confirmation goes here.</p>
            </div>
            {bill.method === 'bank_transfer' && (
              <div>
                <label htmlFor="pay-sender" className="mb-1 block text-sm font-medium text-slate-700">Name on the account you&apos;re paying from <span className="text-red-500">*</span></label>
                <input id="pay-sender" required value={sender} onChange={e => setSender(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-emerald-500" />
                <p className="mt-1 text-xs text-slate-400">Paying from someone else&apos;s account? Put that name, so we can find it.</p>
              </div>
            )}
            {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {bill.method === 'paystack' ? `Pay ${naira(bill.balance)}` : 'I have made the payment'}
            </button>
          </>
        )}
      </form>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Subscription payment">
      <div className="flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-sm text-slate-500">{bill?.payer_name || 'Portal subscription'}</p>
            <p className="text-lg font-bold text-slate-900">{bill && !bill.settled ? <>Pay <span className="text-emerald-600">{naira(bill.balance)}</span></> : 'Portal subscription'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto">{body}</div>
        <p className="flex items-center justify-center gap-1.5 border-t border-slate-100 py-3 text-xs text-slate-400"><Lock className="h-3 w-3" /> Powered by EDUMAX360</p>
      </div>
    </div>
  );
}
