'use client';

/**
 * Shop products: which products each shop sells.
 * Products are added automatically when stock arrives (stock-in / transfer);
 * use this page to add a product before it has stock, add a whole category,
 * or remove a product the shop no longer sells. The point-of-sale screen
 * and the online store only show a shop's own products.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { inventoryLocationAPI, inventoryCategoryAPI, inventoryItemAPI } from '@/lib/api';
import { storeProductAPI, naira } from '@/lib/store.service';
import { Boxes, Loader2, Plus, Trash2, Search, Globe, AlertCircle, CheckCircle2, X } from 'lucide-react';

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Something went wrong.';
}

type Row = { item_id: number; name: string; category: string; quantity: string; price: string; show_online: boolean; is_active: boolean };

export default function ShopProductsPage() {
  const { user, hasPermission } = useAuth();
  const canEdit = !!user?.is_superuser || hasPermission('inventory.add_inventoryitemmodel');

  const [confirm, confirmDialog] = useConfirm();
  const [locations, setLocations] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [locId, setLocId] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [pick, setPick] = useState<Set<number>>(new Set());
  const [catId, setCatId] = useState('');
  const [busy, setBusy] = useState(false);

  const say = (type: 'ok' | 'err', text: string) => { setToast({ type, text }); setTimeout(() => setToast(null), 4000); };

  useEffect(() => {
    inventoryLocationAPI.list().then((r: any) => {
      const list = (Array.isArray(r) ? r : r?.results ?? []).filter((l: any) => ['shop', 'store'].includes(l.location_type));
      setLocations(list);
      const firstShop = list.find((l: any) => l.location_type === 'shop') || list[0];
      if (firstShop) setLocId(firstShop.id);
    }).catch(e => say('err', errText(e)));
    inventoryCategoryAPI.list().then((c: any) => setCategories(Array.isArray(c) ? c : c?.results ?? [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (!locId) return;
    setLoading(true);
    try { setRows(await storeProductAPI.shopProducts(locId)); }
    catch (e) { say('err', errText(e)); }
    finally { setLoading(false); }
  }, [locId]);
  useEffect(() => { load(); }, [load]);

  // product search for "add"
  useEffect(() => {
    if (!adding) return;
    const t = setTimeout(async () => {
      try {
        const r = await inventoryItemAPI.list({ search: q || undefined, is_active: 'true', page_size: 30 } as any);
        setFound(Array.isArray(r) ? r : r?.results ?? []);
      } catch { setFound([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [q, adding]);

  const assigned = useMemo(() => new Set(rows.map(r => r.item_id)), [rows]);
  const loc = locations.find(l => l.id === locId);
  const shown = rows.filter(r => !filter || r.name.toLowerCase().includes(filter.toLowerCase()) || r.category.toLowerCase().includes(filter.toLowerCase()));

  const addPicked = async () => {
    if (!locId || pick.size === 0) return;
    setBusy(true);
    try {
      const r = await storeProductAPI.assignToShop(locId, { item_ids: Array.from(pick) });
      say('ok', `${r.assigned} product(s) added to ${loc?.name}`);
      setPick(new Set());
      load();
    } catch (e) { say('err', errText(e)); } finally { setBusy(false); }
  };

  const addCategory = async () => {
    if (!locId || !catId) return;
    setBusy(true);
    try {
      const r = await storeProductAPI.assignToShop(locId, { category_id: Number(catId) });
      say('ok', `${r.assigned} product(s) from the category added to ${loc?.name}`);
      setCatId('');
      load();
    } catch (e) { say('err', errText(e)); } finally { setBusy(false); }
  };

  const remove = async (r: Row) => {
    if (!locId) return;
    const ok = await confirm({
      title: 'Remove from shop?',
      message: `${r.name} will no longer be sold at ${loc?.name ?? 'this shop'} (till or online). You can add it back any time.`,
      confirmText: 'Remove', tone: 'danger',
    });
    if (!ok) return;
    try { await storeProductAPI.removeFromShop(locId, r.item_id); say('ok', `${r.name} removed`); load(); }
    catch (e) { say('err', errText(e)); }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-16">
      {confirmDialog}
      {toast && (
        <div className={`fixed top-4 right-4 z-[120] flex items-start gap-2 px-4 py-3 rounded-xl shadow-lg border max-w-sm text-sm ${toast.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />} {toast.text}
        </div>
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-200"><Boxes className="h-5 w-5 text-white" /></div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Shop Products</h1>
            <p className="text-xs sm:text-sm text-slate-500">What each shop sells. Products with stock are added automatically.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <select value={locId ?? ''} onChange={e => setLocId(Number(e.target.value))}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-cyan-500">
            {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.location_type}{l.location_type === 'shop' && l.sales_channel !== 'physical' ? ', online' : ''})</option>)}
          </select>
          {canEdit && (
            <button onClick={() => setAdding(a => !a)} className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-bold flex items-center gap-2">
              {adding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {adding ? 'Close' : 'Add products'}
            </button>
          )}
        </div>
      </div>

      {adding && canEdit && (
        <div className="bg-white border border-cyan-100 rounded-2xl p-4 mb-4 grid lg:grid-cols-[1fr_280px] gap-4">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Pick products</p>
            <div className="relative mb-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products"
                className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
            <div className="max-h-64 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
              {found.filter(i => !assigned.has(i.id)).map(i => (
                <label key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={pick.has(i.id)} onChange={() => setPick(s => { const n = new Set(s); n.has(i.id) ? n.delete(i.id) : n.add(i.id); return n; })} />
                  <span className="flex-1 text-slate-700">{i.name}</span>
                  <span className="text-xs text-slate-400">{i.category_name}</span>
                </label>
              ))}
              {found.filter(i => !assigned.has(i.id)).length === 0 && <p className="text-center text-xs text-slate-400 py-6">No more products to add.</p>}
            </div>
            <button disabled={busy || pick.size === 0} onClick={addPicked}
              className="mt-2 px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-bold disabled:opacity-40">Add {pick.size || ''} selected</button>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Or add a whole category</p>
            <select value={catId} onChange={e => setCatId(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500">
              <option value="">Choose category…</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button disabled={busy || !catId} onClick={addCategory}
              className="mt-2 w-full px-4 py-2 rounded-xl border border-cyan-200 text-cyan-700 text-sm font-bold hover:bg-cyan-50 disabled:opacity-40">Add category to {loc?.name || 'shop'}</button>
            <p className="text-[11px] text-slate-400 mt-2">Sizes/colours of a product come with it.</p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter this shop's products"
              className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-500" />
          </div>
          <span className="text-xs text-slate-500">{rows.length} product(s)</span>
        </div>
        {loading ? (
          <div className="flex justify-center py-14"><Loader2 className="h-7 w-7 animate-spin text-cyan-500" /></div>
        ) : shown.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-14">No products in this shop yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase tracking-wide">
                <tr><th className="text-left px-4 py-3">Product</th><th className="text-left px-4 py-3">Category</th><th className="text-right px-4 py-3">Stock</th><th className="text-right px-4 py-3">Price</th><th className="text-left px-4 py-3">Online</th><th /></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {shown.map(r => (
                  <tr key={r.item_id} className={r.is_active ? '' : 'opacity-50'}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{r.name}</td>
                    <td className="px-4 py-2.5 text-slate-500">{r.category}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold ${parseFloat(r.quantity) > 0 ? 'text-slate-800' : 'text-slate-400'}`}>{Number(r.quantity)}</td>
                    <td className="px-4 py-2.5 text-right">{naira(r.price)}</td>
                    <td className="px-4 py-2.5">{r.show_online ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"><Globe className="h-3.5 w-3.5" /> Shown</span> : <span className="text-xs text-slate-400">—</span>}</td>
                    <td className="px-4 py-2.5 text-right">
                      {canEdit && parseFloat(r.quantity) <= 0 && (
                        <button onClick={() => remove(r)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Remove from this shop"><Trash2 className="h-4 w-4" /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
