'use client';

/**
 * Shop products: which products each shop sells.
 * Products are added automatically when stock arrives (stock-in / transfer);
 * use this page to add a product before it has stock, add a whole category,
 * or remove a product the shop no longer sells. The point-of-sale screen
 * and the online store only show a shop's own products.
 */
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { inventoryLocationAPI, inventoryCategoryAPI, inventoryItemAPI } from '@/lib/api';
import { storeProductAPI, naira } from '@/lib/store.service';
import {
  Boxes, Loader2, Plus, Trash2, Search, Globe, AlertCircle, CheckCircle2, X, Store, Warehouse,
  PackageCheck, PackageX, Package, Layers, RefreshCw,
} from 'lucide-react';

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Something went wrong.';
}

type Row = {
  item_id: number; name: string; category: string; quantity: string; price: string; show_online: boolean; is_active: boolean;
  variant_of?: number | null; variant_of_name?: string | null; has_options?: boolean;
};
type StockTab = 'all' | 'in' | 'low' | 'out' | 'online';

const titleCase = (s: string) => (s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const initials = (s: string) => (s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
const TINTS = ['bg-blue-100 text-blue-700', 'bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700', 'bg-cyan-100 text-cyan-700', 'bg-indigo-100 text-indigo-700'];
const tintFor = (s: string) => TINTS[(s || '').toLowerCase().split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];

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
  const [tab, setTab] = useState<StockTab>('all');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [pick, setPick] = useState<Map<number, string>>(new Map());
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

  // Product search inside the "Add products" panel
  useEffect(() => {
    if (!adding) return;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await inventoryItemAPI.list({ search: q || undefined, is_active: 'true', page_size: 30 } as any);
        setFound(Array.isArray(r) ? r : r?.results ?? []);
      } catch { setFound([]); }
      finally { setSearching(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q, adding]);

  const assigned = useMemo(() => new Set(rows.map(r => r.item_id)), [rows]);
  const loc = locations.find(l => l.id === locId);

  const qty = (r: Row) => parseFloat(r.quantity) || 0;
  // Sellable = everything except main products that have options (those are headings only).
  const sellable = useMemo(() => rows.filter(r => !r.has_options), [rows]);
  const stats = useMemo(() => ({
    total: sellable.length,
    inStock: sellable.filter(r => qty(r) > 5).length,
    low: sellable.filter(r => qty(r) > 0 && qty(r) <= 5).length,
    out: sellable.filter(r => qty(r) <= 0).length,
    online: sellable.filter(r => r.show_online).length,
  }), [sellable]);

  const f = filter.toLowerCase();
  const matchesTab = (r: Row) => {
    if (tab === 'in') return qty(r) > 5;
    if (tab === 'low') return qty(r) > 0 && qty(r) <= 5;
    if (tab === 'out') return qty(r) <= 0;
    if (tab === 'online') return r.show_online;
    return true;
  };
  const matchesText = (...s: (string | null | undefined)[]) => !f || s.some(x => (x || '').toLowerCase().includes(f));

  // Build display entries: plain products, and groups (main product heading + its options).
  type Entry = { kind: 'plain'; row: Row } | { kind: 'group'; id: number; name: string; category: string; head: Row | null; all: Row[]; options: Row[] };
  const entries = useMemo<Entry[]>(() => {
    const groups = new Map<number, { id: number; name: string; category: string; head: Row | null; all: Row[] }>();
    const plain: Row[] = [];
    for (const r of rows) {
      if (r.has_options) {
        const g = groups.get(r.item_id) ?? { id: r.item_id, name: r.name, category: r.category, head: null, all: [] };
        g.head = r; g.name = r.name; groups.set(r.item_id, g);
      } else if (r.variant_of) {
        const g = groups.get(r.variant_of) ?? { id: r.variant_of, name: r.variant_of_name || r.name, category: r.category, head: null, all: [] };
        g.all.push(r); groups.set(r.variant_of, g);
      } else plain.push(r);
    }
    const out: (Entry & { sort: string })[] = [];
    for (const r of plain) {
      if (matchesText(r.name, r.category) && matchesTab(r)) out.push({ kind: 'plain', row: r, sort: r.name.toLowerCase() });
    }
    for (const g of groups.values()) {
      const groupText = matchesText(g.name, g.category);
      const options = g.all.filter(o => matchesTab(o) && (groupText || matchesText(o.name)));
      const headOnly = g.all.length === 0 && tab === 'all' && groupText;
      if (options.length || headOnly) out.push({ kind: 'group', ...g, options, sort: g.name.toLowerCase() });
    }
    return out.sort((a, b) => a.sort.localeCompare(b.sort));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, f, tab]);
  const shownCount = entries.reduce((n, e) => n + (e.kind === 'plain' ? 1 : e.options.length), 0);

  const stockBadge = (n: number) => n <= 0
    ? { text: 'Out of stock', cls: 'bg-rose-50 text-rose-600' }
    : n <= 5 ? { text: `${n} left`, cls: 'bg-amber-50 text-amber-700' } : { text: `${n}`, cls: 'bg-emerald-50 text-emerald-700' };

  const addPicked = async () => {
    if (!locId || pick.size === 0) return;
    setBusy(true);
    try {
      const r = await storeProductAPI.assignToShop(locId, { item_ids: Array.from(pick.keys()) });
      say('ok', `${r.assigned} product(s) added to ${loc?.name}`);
      setPick(new Map());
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

  const togglePick = (i: any) => setPick(s => {
    const n = new Map(s);
    n.has(i.id) ? n.delete(i.id) : n.set(i.id, i.name);
    return n;
  });

  const productRow = (r: Row, option: boolean) => {
    const n = qty(r);
    const stock = stockBadge(n);
    // Options show just their own label (e.g. "Size 10") under the main product.
    const parent = r.variant_of_name || '';
    const label = option && parent && r.name.toLowerCase().startsWith(parent.toLowerCase())
      ? r.name.slice(parent.length).replace(/^[\s\-–—:/(]+|\)$/g, '') || r.name : r.name;
    return (
      <tr key={r.item_id} className={`hover:bg-slate-50/50 transition-colors ${r.is_active ? '' : 'opacity-50'}`}>
        <td className={`py-3 ${option ? 'pl-12 pr-5' : 'px-5'}`}>
          <div className="flex items-center gap-3 min-w-0">
            {option
              ? <span className="w-5 h-5 border-l-2 border-b-2 border-slate-200 rounded-bl-md -mt-3 shrink-0" />
              : <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${tintFor(r.name)}`}>{initials(r.name)}</div>}
            <div className="min-w-0">
              <p className={`truncate ${option ? 'font-medium text-slate-700' : 'font-semibold text-slate-800'}`}>{titleCase(label)}</p>
              {!r.is_active && <p className="text-[11px] text-slate-400">Inactive product</p>}
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          {!option && <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">{titleCase(r.category)}</span>}
        </td>
        <td className="px-4 py-3 text-right">
          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${stock.cls}`}>{stock.text}</span>
        </td>
        <td className="px-4 py-3 text-right font-semibold text-slate-800">{naira(r.price)}</td>
        <td className="px-4 py-3 text-center">
          {!option && (r.show_online
            ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[11px] font-bold"><Globe className="h-3 w-3" /> Shown</span>
            : <span className="text-xs text-slate-300">—</span>)}
        </td>
        <td className="px-5 py-3 text-right">
          {canEdit && n <= 0 ? (
            <button onClick={() => remove(r)} title="Remove from this shop"
              className="p-1.5 rounded-lg text-rose-600 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition-colors">
              <Trash2 className="h-4 w-4" />
            </button>
          ) : canEdit ? (
            <span className="text-[11px] text-slate-300" title="Products with stock can't be removed">—</span>
          ) : null}
        </td>
      </tr>
    );
  };

  const TABS: { key: StockTab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: stats.total },
    { key: 'in', label: 'In stock', count: stats.inStock },
    { key: 'low', label: 'Low (5 or less)', count: stats.low },
    { key: 'out', label: 'Out of stock', count: stats.out },
    { key: 'online', label: 'Shown online', count: stats.online },
  ];

  return (
    <div className="space-y-6 pb-16">
      {confirmDialog}
      {toast && (
        <div className={`fixed top-4 right-4 z-[120] flex items-start gap-2 px-4 py-3 rounded-xl shadow-lg border max-w-sm text-sm ${toast.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />} {toast.text}
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-cyan-200">
              <Boxes className="h-5 w-5 text-white" />
            </div>
            Shop Products
          </h1>
          <p className="text-sm text-slate-400 mt-1 pl-12">What each shop sells at the till and online. Products with stock are added automatically.</p>
        </div>
        {canEdit && (
          <button onClick={() => setAdding(true)} disabled={!locId}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-sm font-semibold rounded-xl hover:from-cyan-700 hover:to-blue-700 transition-all shadow-md shadow-cyan-200 disabled:opacity-50">
            <Plus className="h-4 w-4" /> Add products
          </button>
        )}
      </div>

      {/* ── Shop picker ── */}
      <div className="flex gap-3 overflow-x-auto pb-1">
        {locations.map(l => {
          const on = l.id === locId;
          const online = l.location_type === 'shop' && l.sales_channel && l.sales_channel !== 'physical';
          return (
            <button key={l.id} onClick={() => { setLocId(l.id); setTab('all'); }}
              className={`shrink-0 min-w-[190px] text-left px-4 py-3 rounded-2xl border transition-all ${on
                ? 'bg-white border-cyan-400 ring-2 ring-cyan-100 shadow-sm'
                : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm'}`}>
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${on ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {l.location_type === 'shop' ? <Store className="h-4 w-4" /> : <Warehouse className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-bold truncate ${on ? 'text-slate-900' : 'text-slate-700'}`}>{l.name}</p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    {l.location_type === 'shop' ? 'Shop' : 'Store'}
                    {online && <><span>·</span><Globe className="h-3 w-3 text-indigo-500" /><span className="text-indigo-600 font-semibold">Online</span></>}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Stat strip ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Products in this shop', value: stats.total, icon: Package, tint: 'bg-blue-50 text-blue-600' },
          { label: 'In stock', value: stats.inStock + stats.low, icon: PackageCheck, tint: 'bg-emerald-50 text-emerald-600' },
          { label: 'Out of stock', value: stats.out, icon: PackageX, tint: 'bg-rose-50 text-rose-600' },
          { label: 'Shown to parents online', value: stats.online, icon: Globe, tint: 'bg-indigo-50 text-indigo-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.tint}`}><s.icon className="h-5 w-5" /></div>
            <div>
              <p className="text-xs text-slate-400">{s.label}</p>
              <p className="text-xl font-bold text-slate-800">{loading ? '—' : s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── List card ── */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex gap-1.5 overflow-x-auto">
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${tab === t.key
                  ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
                {t.label}
                <span className={`px-1.5 rounded-full text-[10px] ${tab === t.key ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 lg:ml-auto">
            <div className="relative w-full lg:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search product or category"
                className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-500" />
            </div>
            <button onClick={load} title="Refresh" className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-cyan-500" /></div>
        ) : entries.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-14 h-14 bg-cyan-50 rounded-2xl flex items-center justify-center mx-auto mb-3"><Boxes className="h-7 w-7 text-cyan-300" /></div>
            <p className="font-semibold text-slate-700">{rows.length === 0 ? 'No products in this shop yet' : 'Nothing matches'}</p>
            <p className="text-sm text-slate-400 mt-1">{rows.length === 0 ? 'Add products, or stock some in and they appear here automatically.' : 'Try another tab or search.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/60 border-b border-slate-100">
                <tr className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Product</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-right px-4 py-3">Stock here</th>
                  <th className="text-right px-4 py-3">Price</th>
                  <th className="text-center px-4 py-3">Online</th>
                  <th className="text-right px-5 py-3 w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {entries.map(e => {
                  if (e.kind === 'plain') return productRow(e.row, false);
                  const total = e.all.reduce((s, o) => s + qty(o), 0);
                  const leftover = e.head ? qty(e.head) : 0;
                  const prices = e.all.map(o => parseFloat(o.price) || 0).filter(p => p > 0);
                  const lo = prices.length ? Math.min(...prices) : 0, hi = prices.length ? Math.max(...prices) : 0;
                  const online = e.head ? e.head.show_online : e.all.some(o => o.show_online);
                  const t = stockBadge(total);
                  return (
                    <Fragment key={`g${e.id}`}>
                      <tr className="bg-slate-50/70">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${tintFor(e.name)}`}>{initials(e.name)}</div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 truncate">{titleCase(e.name)}</p>
                              <p className="text-[11px] text-slate-400">
                                {e.all.length} option{e.all.length === 1 ? '' : 's'} here · stock is kept on each option
                              </p>
                              {leftover > 0 && (
                                <p className="text-[11px] text-amber-700 font-semibold mt-0.5" title="Old stock recorded on the main product. Stock it out and stock in the right options.">
                                  {leftover} old unit(s) on the main product — stock out and re-enter on the options
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">{titleCase(e.category)}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${t.cls}`} title="Total of all options">
                            {total <= 0 ? 'Out of stock' : `${total} total`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-500 text-xs">
                          {prices.length ? (lo === hi ? naira(lo) : `${naira(lo)} – ${naira(hi)}`) : '—'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {online
                            ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[11px] font-bold"><Globe className="h-3 w-3" /> Shown</span>
                            : <span className="text-xs text-slate-300">—</span>}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {canEdit && e.head && e.all.length === 0 && leftover <= 0 ? (
                            <button onClick={() => remove(e.head!)} title="Remove from this shop"
                              className="p-1.5 rounded-lg text-rose-600 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition-colors">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                      {e.options.map(o => productRow(o, true))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-slate-50 bg-slate-50/40 text-xs text-slate-400">
              Showing {shownCount} of {sellable.length} product(s) at {loc?.name}. Products with sizes/colours are grouped under the main product, which only holds the options. Only products with no stock can be removed.
            </div>
          </div>
        )}
      </div>

      {/* ── Add products panel ── */}
      {adding && canEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[480px] bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between px-6 py-5 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add products</h3>
                <p className="text-xs text-slate-500">to <span className="font-semibold text-slate-700">{loc?.name}</span>. Sizes and colours of a product come with it.</p>
              </div>
              <button onClick={() => setAdding(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="h-5 w-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Whole category */}
              <div className="rounded-2xl border border-cyan-100 bg-cyan-50/40 p-4">
                <p className="text-xs font-bold text-cyan-800 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" /> Add a whole category</p>
                <div className="flex gap-2">
                  <select value={catId} onChange={e => setCatId(e.target.value)}
                    className="flex-1 border border-slate-200 bg-white rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500">
                    <option value="">Choose category…</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button disabled={busy || !catId} onClick={addCategory}
                    className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-bold disabled:opacity-40">Add</button>
                </div>
              </div>

              {/* Pick products */}
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Or pick products</p>
                <div className="relative mb-3">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products" autoFocus
                    className="w-full border border-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500" />
                  {searching && <Loader2 className="h-4 w-4 animate-spin text-cyan-500 absolute right-3 top-1/2 -translate-y-1/2" />}
                </div>
                {pick.size > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {Array.from(pick.entries()).map(([id, name]) => (
                      <span key={id} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-cyan-50 border border-cyan-100 text-cyan-800 text-xs font-semibold">
                        {titleCase(name)}
                        <button onClick={() => setPick(s => { const n = new Map(s); n.delete(id); return n; })} className="p-0.5 rounded-full hover:bg-cyan-100"><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="border border-slate-100 rounded-2xl divide-y divide-slate-50 overflow-hidden">
                  {found.filter(i => !assigned.has(i.id)).map(i => {
                    const on = pick.has(i.id);
                    return (
                      <label key={i.id} className={`flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer transition-colors ${on ? 'bg-cyan-50/60' : 'hover:bg-slate-50'}`}>
                        <input type="checkbox" checked={on} onChange={() => togglePick(i)} className="rounded text-cyan-600 focus:ring-cyan-500" />
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${tintFor(i.name)}`}>{initials(i.name)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-700 truncate">{titleCase(i.name)}</p>
                          <p className="text-[11px] text-slate-400 truncate">{i.category_name}</p>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">{naira(i.current_selling_price)}</span>
                      </label>
                    );
                  })}
                  {!searching && found.filter(i => !assigned.has(i.id)).length === 0 && (
                    <p className="text-center text-xs text-slate-400 py-8">{q ? 'No products match.' : 'Every product is already in this shop.'}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center gap-3">
              <button onClick={() => setAdding(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50">Done</button>
              <button disabled={busy || pick.size === 0} onClick={addPicked}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-sm font-bold disabled:opacity-40 flex items-center justify-center gap-2">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add {pick.size > 0 ? `${pick.size} selected` : 'selected'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
