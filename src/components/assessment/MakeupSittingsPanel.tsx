'use client';

/**
 * Schedule page → Make-up sittings.
 * Open a schedule again (another day or time) for students who missed it.
 * Students who already submitted are reopened from the proctoring page instead.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { examSchedulesAPI, type MakeupSitting } from '@/lib/assessment.service';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { CalendarClock, Loader2, Plus, Users, X, CheckCircle2, AlertCircle, Search } from 'lucide-react';

interface Props {
  scheduleId: number;
  durationMinutes: number;
  canManage: boolean;
}

function errText(e: any): string {
  const d = e?.response?.data;
  if (d?.error) return d.error;
  if (d && typeof d === 'object') {
    const first = Object.values(d)[0] as any;
    if (Array.isArray(first)) return String(first[0]);
    if (typeof first === 'string') return first;
  }
  return e?.message || 'Something went wrong.';
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** yyyy-MM-ddTHH:mm in local time, for datetime-local inputs */
function localInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function MakeupSittingsPanel({ scheduleId, durationMinutes, canManage }: Props) {
  const [sittings, setSittings] = useState<MakeupSitting[]>([]);
  const [absent, setAbsent] = useState<{ id: number; name: string; registration_number: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [everyone, setEveryone] = useState(true);
  const [picked, setPicked] = useState<number[]>([]);
  const [reason, setReason] = useState('');
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState(false);

  const say = (type: 'ok' | 'err', text: string) => { setMsg({ type, text }); setTimeout(() => setMsg(null), 5000); };

  const load = useCallback(async () => {
    try {
      const d = await examSchedulesAPI.makeupSittings(scheduleId);
      setSittings(d.sittings || []);
      setAbsent(d.absent_students || []);
    } catch (e) { say('err', errText(e)); } finally { setLoading(false); }
  }, [scheduleId]);

  useEffect(() => { load(); }, [load]);

  const startNew = () => {
    // Default: tomorrow 9am, entry until 3pm
    const s = new Date(); s.setDate(s.getDate() + 1); s.setHours(9, 0, 0, 0);
    const c = new Date(s); c.setHours(15, 0, 0, 0);
    setStartsAt(localInput(s)); setClosesAt(localInput(c));
    setEveryone(true); setPicked([]); setReason(''); setQ('');
    setOpen(true);
  };

  const save = async () => {
    if (!startsAt || !closesAt) return say('err', 'Set when the sitting opens and the last entry time.');
    if (!everyone && picked.length === 0) return say('err', 'Pick at least one student, or open it to everyone who missed it.');
    setSaving(true);
    try {
      await examSchedulesAPI.addMakeupSitting(scheduleId, {
        starts_at: new Date(startsAt).toISOString(),
        entry_closes_at: new Date(closesAt).toISOString(),
        open_to_all_absent: everyone,
        student_ids: everyone ? [] : picked,
        reason: reason.trim(),
      });
      setOpen(false);
      say('ok', 'Make-up sitting added. Students can enter with their usual exam code and PIN.');
      load();
    } catch (e) { say('err', errText(e)); } finally { setSaving(false); }
  };

  const cancel = async (s: MakeupSitting) => {
    const ok = await confirmDialog({
      title: 'Close this make-up sitting?',
      message: 'No new student can start it. Anyone already writing keeps their time.',
      confirmText: 'Close sitting', tone: 'danger',
    });
    if (!ok) return;
    try { await examSchedulesAPI.cancelMakeupSitting(scheduleId, s.id); say('ok', 'Make-up sitting closed'); load(); }
    catch (e) { say('err', errText(e)); }
  };

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? absent.filter(a => a.name.toLowerCase().includes(t) || (a.registration_number || '').toLowerCase().includes(t)) : absent;
  }, [absent, q]);

  const toggle = (id: number) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center"><CalendarClock className="h-5 w-5 text-indigo-600" /></div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Make-up sittings</h3>
            <p className="text-xs text-slate-500">Open this exam again for students who missed it (illness, excursion…). Each gets the full {durationMinutes} minutes.</p>
          </div>
        </div>
        {canManage && (
          <button onClick={startNew} className="shrink-0 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add make-up
          </button>
        )}
      </div>

      {msg && (
        <div className={`mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>
          {msg.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </div>
      )}

      {loading ? (
        <div className="py-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-slate-400" /></div>
      ) : sittings.length === 0 ? (
        <p className="text-sm text-slate-500">
          No make-up sittings. {absent.length > 0 ? `${absent.length} student${absent.length !== 1 ? 's have' : ' has'} not started this exam.` : 'Every student has started this exam.'}
        </p>
      ) : (
        <div className="space-y-2">
          {sittings.map(s => {
            const closed = !s.is_active || new Date(s.entry_closes_at) < new Date();
            return (
              <div key={s.id} className={`flex items-center gap-3 border rounded-xl p-3 ${s.is_open ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-100'} ${closed ? 'opacity-60' : ''}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800">
                    {fmt(s.starts_at)} → last entry {fmt(s.entry_closes_at)}
                    {s.is_open && <span className="ml-2 text-[10px] font-bold uppercase text-emerald-700">Open now</span>}
                    {!s.is_active && <span className="ml-2 text-[10px] font-bold uppercase text-slate-500">Closed</span>}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {s.open_to_all_absent ? 'Everyone who missed it' : `${s.students_detail.length} picked: ${s.students_detail.map(x => x.name).join(', ')}`}
                    {s.started_count > 0 && ` · ${s.started_count} started`}
                    {s.reason && ` · ${s.reason}`}
                  </p>
                </div>
                {canManage && s.is_active && !closed && (
                  <button onClick={() => cancel(s)} title="Close sitting" className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><X className="h-4 w-4" /></button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => !saving && setOpen(false)}>
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="px-6 pt-6 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Add a make-up sitting</h3>
              <p className="text-sm text-slate-500">Students start any time in the window and get the full {durationMinutes} minutes.</p>
            </div>
            <div className="px-6 pb-4 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Opens</label>
                  <input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Last entry</label>
                  <input type="datetime-local" value={closesAt} onChange={e => setClosesAt(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setEveryone(true)} className={`p-3 rounded-xl border text-left text-sm ${everyone ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'}`}>
                  <span className="font-semibold text-slate-800 block">Everyone who missed it</span>
                  <span className="text-xs text-slate-500">{absent.length} student{absent.length !== 1 ? 's' : ''}</span>
                </button>
                <button onClick={() => setEveryone(false)} className={`p-3 rounded-xl border text-left text-sm ${!everyone ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'}`}>
                  <span className="font-semibold text-slate-800 block flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Chosen students</span>
                  <span className="text-xs text-slate-500">{picked.length} picked</span>
                </button>
              </div>
              {!everyone && (
                <div className="border border-slate-200 rounded-xl">
                  <div className="p-2 border-b border-slate-100 relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or reg. no." className="w-full pl-7 pr-2 py-1.5 text-sm outline-none" />
                  </div>
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
                    {shown.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500">{absent.length === 0 ? 'Every student has started this exam. Reopen submitted students from the proctoring page.' : 'No match.'}</p>
                    ) : shown.map(a => (
                      <label key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={picked.includes(a.id)} onChange={() => toggle(a.id)} className="h-4 w-4 accent-indigo-600" />
                        <span className="flex-1">{a.name}</span>
                        <span className="text-xs text-slate-400">{a.registration_number}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide block mb-1">Reason (optional)</label>
                <input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Students on excursion" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
            </div>
            <div className="flex gap-2 p-4 bg-slate-50 border-t border-slate-100">
              <button onClick={() => setOpen(false)} disabled={saving} className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Add sitting
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
