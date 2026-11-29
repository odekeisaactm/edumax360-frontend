'use client';

/**
 * Product page → "Online Store" tab: show to parents, description,
 * pictures, and sizes / colours (each variant is its own stock item).
 */
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { inventoryItemAPI, inventoryLocationAPI } from '@/lib/api';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { storeProductAPI, naira } from '@/lib/store.service';
import { Globe, ImagePlus, Trash2, Loader2, Plus, X, Layers, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  item: any;                 // InventoryItem incl. show_online, description, images, variants, variant_of
  canEdit: boolean;
  onChanged: () => void;
}

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Something went wrong.';
}

export default function OnlineStorePanel({ item, canEdit, onChanged }: Props) {
  const isVariant = !!item.variant_of;
  const [showOnline, setShowOnline] = useState<boolean>(!!item.show_online);
  const [description, setDescription] = useState<string>(item.description || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [attrName, setAttrName] = useState('Size');
  const [values, setValues] = useState('');
  const [priceOverride, setPriceOverride] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const [removing, setRemoving] = useState<number | null>(null);

  const say = (type: 'ok' | 'err', text: string) => { setMsg({ type, text }); setTimeout(() => setMsg(null), 4000); };

  // Online shops (Sells: Online or Both) this product can be listed in.
  const [onlineShops, setOnlineShops] = useState<{ id: number; name: string }[]>([]);
  const [addShop, setAddShop] = useState('');
  const [assigning, setAssigning] = useState(false);
  useEffect(() => {
    inventoryLocationAPI.list().then((r: any) => {
      const list = (Array.isArray(r) ? r : r?.results ?? []) as any[];
      setOnlineShops(list.filter(l => l.location_type === 'shop' && l.is_active !== false && ['online', 'both'].includes(l.sales_channel))
        .map(l => ({ id: l.id, name: l.name })));
    }).catch(() => {});
  }, []);
  const inShopIds = new Set<number>((item.location_stocks || []).map((s: any) => s.location));
  const listedIn = onlineShops.filter(s => inShopIds.has(s.id));
  const notIn = onlineShops.filter(s => !inShopIds.has(s.id));

  if (isVariant) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-sm text-slate-600">
        {confirmDialog}
        This is a size/colour of <Link href={`/dashboard/staff/inventory/items/${item.variant_of}`} className="font-semibold text-indigo-600 hover:underline">{item.variant_of_name}</Link>.
        Pictures, description and &quot;show to parents&quot; are set on the main product.
        <p className="mt-2 text-xs text-slate-500">Options: {Object.entries(item.attributes || {}).map(([k, v]) => `${k}: ${v}`).join(', ') || '—'}</p>
      </div>
    );
  }

  /** "Show to parents" saves as soon as it is switched. */
  const toggleOnline = async (on: boolean) => {
    setShowOnline(on);
    setSaving(true);
    try {
      await inventoryItemAPI.update(item.id, { show_online: on } as any);
      say('ok', on ? 'Now shown to parents' : 'Hidden from parents');
      onChanged();
    } catch (e) { setShowOnline(!on); say('err', errText(e)); } finally { setSaving(false); }
  };

  const assignTo = async () => {
    if (!addShop) return;
    setAssigning(true);
    try {
      await storeProductAPI.assignToShop(Number(addShop), { item_ids: [item.id] });
      say('ok', 'Added to the shop');
      setAddShop('');
      onChanged();
    } catch (e) { say('err', errText(e)); } finally { setAssigning(false); }
  };

  const save = async () => {
    setSaving(true);
    try {
      await inventoryItemAPI.update(item.id, { description } as any);
      say('ok', 'Saved');
      onChanged();
    } catch (e) { say('err', errText(e)); } finally { setSaving(false); }
  };

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      await storeProductAPI.uploadImages(item.id, Array.from(files));
      say('ok', 'Picture uploaded');
      onChanged();
    } catch (e) { say('err', errText(e)); } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeImage = async (id: number) => {
    if (!(await confirm({ title: 'Remove this picture?', message: 'Parents will no longer see it in the store.', confirmText: 'Remove', tone: 'danger' }))) return;
    try { await storeProductAPI.deleteImage(id); onChanged(); } catch (e) { say('err', errText(e)); }
  };

  /** Delete an option; if it has history (stock-ins, sales, orders), offer to deactivate it instead. */
  const removeOption = async (v: any) => {
    const label = Object.values(v.attributes || {}).join(', ') || v.name;
    if (!(await confirm({ title: `Delete "${label}"?`, message: 'This option will be removed for good. This cannot be undone.', confirmText: 'Delete', tone: 'danger' }))) return;
    setRemoving(v.id);
    try {
      await inventoryItemAPI.delete(v.id);
      say('ok', `"${label}" deleted`);
      onChanged();
    } catch (e: any) {
      const used = e?.response?.status === 400 || /used|protect/i.test(errText(e));
      if (used && await confirm({
        title: `Can't delete "${label}"`,
        message: 'It has stock or sales history, which must be kept.\n\nDeactivate it instead? It will stop showing in the till and the parent store.',
        confirmText: 'Deactivate', tone: 'danger',
      })) {
        try {
          await inventoryItemAPI.update(v.id, { is_active: false } as any);
          say('ok', `"${label}" deactivated`);
          onChanged();
        } catch (e2) { say('err', errText(e2)); }
      } else if (!used) {
        say('err', errText(e));
      }
    } finally { setRemoving(null); }
  };

  const reactivate = async (v: any) => {
    try { await inventoryItemAPI.update(v.id, { is_active: true } as any); say('ok', 'Option active again'); onChanged(); }
    catch (e) { say('err', errText(e)); }
  };

  const createVariants = async () => {
    const list = values.split(',').map(v => v.trim()).filter(Boolean);
    if (!attrName.trim() || list.length === 0) return;
    setCreating(true);
    try {
      const price = priceOverride.trim() ? Number(priceOverride) : null;
      const r = await storeProductAPI.createVariants(item.id, list.map(v => ({ attributes: { [attrName.trim()]: v }, price })));
      say('ok', `${r.length} option(s) created — stock them in like any product.`);
      setValues(''); setPriceOverride('');
      onChanged();
    } catch (e) { say('err', errText(e)); } finally { setCreating(false); }
  };

  const dirty = description !== (item.description || '');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      {confirmDialog}
      {msg && (
        <div className={`lg:col-span-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>
          {msg.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </div>
      )}

      {/* Listing */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2"><Globe className="h-3.5 w-3.5" /> Parent store listing</h3>
        <label className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${showOnline ? 'border-indigo-200 bg-indigo-50/50' : 'border-slate-100'}`}>
          <div>
            <p className="text-sm font-semibold text-slate-800">Show to parents</p>
            <p className="text-xs text-slate-500">Appears in the online store if a shop that sells it is online.</p>
          </div>
          <input type="checkbox" checked={showOnline} disabled={!canEdit || saving} onChange={e => toggleOnline(e.target.checked)} className="h-5 w-5 accent-indigo-600" />
        </label>
        <div className="rounded-xl border border-slate-100 p-3 text-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Online shops selling it</p>
          {onlineShops.length === 0 ? (
            <p className="text-xs text-amber-700">No shop sells online yet. Set a shop&apos;s &quot;Sells&quot; to Online or Both under Locations.</p>
          ) : listedIn.length === 0 ? (
            <p className="text-xs text-amber-700">Not in any online shop yet, so parents can&apos;t see it. Add it to a shop below.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {listedIn.map(s => <span key={s.id} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">{s.name}</span>)}
            </div>
          )}
          {canEdit && notIn.length > 0 && (
            <div className="flex gap-2 mt-2">
              <select value={addShop} onChange={e => setAddShop(e.target.value)} className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white">
                <option value="">Add to a shop…</option>
                {notIn.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button onClick={assignTo} disabled={!addShop || assigning} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1">
                {assigning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add
              </button>
            </div>
          )}
        </div>
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Description</label>
          <textarea value={description} disabled={!canEdit} onChange={e => setDescription(e.target.value)} rows={4}
            placeholder="e.g. 100% cotton. Order one size up for growing children."
            className="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        {canEdit && (
          <button onClick={save} disabled={saving || !dirty}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-40 flex items-center gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save description
          </button>
        )}
      </div>

      {/* Pictures */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2"><ImagePlus className="h-3.5 w-3.5" /> Pictures</h3>
          {canEdit && (
            <>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => upload(e.target.files)} />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 flex items-center gap-1.5">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add pictures
              </button>
            </>
          )}
        </div>
        {(item.images || []).length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No pictures yet. The first picture is the cover.</p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {item.images.map((im: any, i: number) => (
              <div key={im.id} className="relative group aspect-square rounded-xl overflow-hidden bg-slate-50 border border-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" className="w-full h-full object-cover" />
                {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-bold text-white">Cover</span>}
                {canEdit && (
                  <button onClick={() => removeImage(im.id)} className="absolute top-1 right-1 p-1 rounded-md bg-white/90 text-rose-600 opacity-0 group-hover:opacity-100">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-slate-400 mt-2">Pictures are resized automatically.</p>
      </div>

      {/* Variants */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 lg:col-span-2">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-3"><Layers className="h-3.5 w-3.5" /> Sizes / colours</h3>
        {(item.variants || []).length > 0 ? (
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-400 uppercase"><tr><th className="text-left py-2">Option</th><th className="text-right py-2">Price</th><th className="text-right py-2">Stock</th><th /></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {item.variants.map((v: any) => (
                  <tr key={v.id} className={v.is_active === false ? 'opacity-50' : ''}>
                    <td className="py-2 text-slate-700">
                      {Object.values(v.attributes || {}).join(', ') || v.name}
                      {v.is_active === false && <span className="ml-2 text-[10px] font-bold text-slate-500 uppercase">Inactive</span>}
                    </td>
                    <td className="py-2 text-right">{naira(v.price)}</td>
                    <td className="py-2 text-right font-semibold">{Number(v.total_quantity)}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <Link href={`/dashboard/staff/inventory/items/${v.id}`} className="text-xs font-semibold text-indigo-600 hover:underline">Open</Link>
                      {canEdit && (v.is_active === false ? (
                        <button onClick={() => reactivate(v)} className="ml-3 text-xs font-semibold text-emerald-600 hover:underline">Activate</button>
                      ) : (
                        <button onClick={() => removeOption(v)} disabled={removing === v.id}
                          className="ml-3 text-xs font-semibold text-rose-600 hover:underline disabled:opacity-40 inline-flex items-center gap-1">
                          {removing === v.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />} Delete
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500 mb-3">No options yet. Add sizes or colours if parents must choose one; each option keeps its own stock.</p>
        )}
        {canEdit && (
          <div className="grid sm:grid-cols-[140px_1fr_140px_auto] gap-2 items-end">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">Option name</label>
              <input value={attrName} onChange={e => setAttrName(e.target.value)} placeholder="Size"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">Values (comma separated)</label>
              <input value={values} onChange={e => setValues(e.target.value)} placeholder="S, M, L, XL"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">Price (optional)</label>
              <input value={priceOverride} onChange={e => setPriceOverride(e.target.value.replace(/[^\d.]/g, ''))} placeholder={String(item.current_selling_price)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <button onClick={createVariants} disabled={creating || !values.trim()}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-40 flex items-center gap-2 h-[38px]">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
            </button>
          </div>
        )}
        <p className="text-[11px] text-slate-400 mt-2">Each option becomes its own product line (e.g. &quot;PE Shirt (M)&quot;) — stock it in and price it individually.</p>
      </div>
    </div>
  );
}
