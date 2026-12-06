'use client';

/**
 * Parent online store: browse the school's products, add to cart, then
 * checkout. Products from every online shop appear together; each shows
 * where it is collected.
 */
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useWard, wardFirstName } from '@/context/WardContext';
import { storeAPI, naira, type StoreCatalogue, type StoreProduct, type StoreVariant } from '@/lib/store.service';
import { useStoreCart } from '@/components/store/useStoreCart';
import { ShoppingBag, Search, X, Loader2, AlertCircle, Plus, Minus, ShoppingCart, Store, Package, Info, ReceiptText, Trash2 } from 'lucide-react';

function errText(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Could not load the store.';
}

export default function ParentStorePage() {
  const { selectedWard } = useWard();
  const cart = useStoreCart(selectedWard?.id);
  const [data, setData] = useState<StoreCatalogue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<number | 'all'>('all');
  const [shop, setShop] = useState<number | 'all'>('all');
  const [open, setOpen] = useState<StoreProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    storeAPI.catalogue()
      .then(d => { if (alive) { setData(d); setError(null); } })
      .catch(e => { if (alive) setError(errText(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const products = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.products.filter(p =>
      (category === 'all' || p.category.id === category) &&
      (shop === 'all' || p.variants.some(v => v.shops.some(s => s.id === shop))) &&
      (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
  }, [data, search, category, shop]);

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>;
  }
  if (error) {
    return (
      <div className="max-w-lg mx-auto mt-16 bg-white border border-rose-100 rounded-2xl p-6 text-center">
        <AlertCircle className="h-8 w-8 text-rose-500 mx-auto mb-2" />
        <p className="font-semibold text-slate-800">Store unavailable</p>
        <p className="text-sm text-slate-500 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-28">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200">
            <ShoppingBag className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{data?.settings.store_name || 'School Store'}</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Order and pay from home — collect at school{selectedWard ? ` for ${wardFirstName(selectedWard)}` : ''}.
            </p>
          </div>
        </div>
        <Link href="/dashboard/parent/store/orders"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <ReceiptText className="h-4 w-4" /> My Orders
        </Link>
      </div>

      {data?.settings.notice && (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 text-sm text-indigo-900">
          <Info className="h-4 w-4 mt-0.5 shrink-0" /> <span>{data.settings.notice}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search the store"
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        {data && data.shops.length > 1 && (
          <select value={shop} onChange={e => setShop(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="all">All shops</option>
            {data.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>
      {data && data.categories.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-1 px-1">
          {[{ id: 'all' as const, name: 'All' }, ...data.categories].map(c => (
            <button key={String(c.id)} onClick={() => setCategory(c.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                category === c.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'}`}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      {products.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-100 rounded-2xl">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">{data?.products.length ? 'No products match your search.' : 'The store has no products yet.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {products.map(p => <ProductCard key={p.id} p={p} mode={data?.settings.out_of_stock} onOpen={() => setOpen(p)} />)}
        </div>
      )}

      {/* Floating cart */}
      {cart.count > 0 && (
        <button onClick={() => setCartOpen(true)}
          className="fixed bottom-5 right-5 z-30 flex items-center gap-3 pl-4 pr-5 py-3 rounded-2xl bg-slate-900 text-white shadow-2xl hover:bg-slate-800">
          <span className="relative">
            <ShoppingCart className="h-5 w-5" />
            <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-500 text-[10px] font-bold flex items-center justify-center">{cart.count}</span>
          </span>
          <span className="text-sm font-bold">{naira(cart.total)}</span>
        </button>
      )}

      {open && <ProductModal product={open} wardId={selectedWard?.id}
        mode={data?.settings.out_of_stock} onClose={() => setOpen(null)}
        onAdded={() => { setOpen(null); setCartOpen(true); }} />}
      {cartOpen && (
        <CartDrawer
          wardId={selectedWard?.id}
          wardName={wardFirstName(selectedWard)}
          imageFor={(itemId: number) => {
            const prod = data?.products.find(pr => pr.variants.some(v => v.id === itemId));
            return prod?.images[0]?.url;
          }}
          onClose={() => setCartOpen(false)}
        />
      )}
    </div>
  );
}

/** Out-of-stock behaviour from store settings. 'quiet' takes orders with no label at all. */
type StockMode = 'hide' | 'show' | 'preorder' | 'quiet' | undefined;

function ProductCard({ p, mode, onOpen }: { p: StoreProduct; mode: StockMode; onOpen: () => void }) {
  const img = p.images[0]?.url;
  const shops = Array.from(new Set(p.variants.flatMap(v => v.shops.map(s => s.name))));
  return (
    <button onClick={onOpen} className="group text-left bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-200 transition-all">
      <div className="aspect-square bg-white relative border-b border-slate-100">
        {img
          // Whole picture, never cropped (school photos vary in shape)
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt={p.name} className="w-full h-full object-contain" loading="lazy" />
          : <div className="w-full h-full flex items-center justify-center"><Package className="h-10 w-10 text-slate-300" /></div>}
        {!p.in_stock && mode !== 'quiet' && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-white/90 text-[11px] font-bold text-rose-600">
            {mode === 'preorder' && p.variants.some(v => v.orderable) ? 'Pre-order' : 'Out of stock'}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wide truncate">{p.category.name}</p>
        <p className="text-sm font-semibold text-slate-900 line-clamp-2 min-h-[2.5rem]">{p.name}</p>
        <p className="text-base font-bold text-slate-900 mt-1">
          {p.price_min === p.price_max ? naira(p.price_min) : `${naira(p.price_min)} – ${naira(p.price_max)}`}
        </p>
        {shops.length > 0 && (
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate"><Store className="h-3 w-3 shrink-0" /> Pick up: {shops.join(', ')}</p>
        )}
      </div>
    </button>
  );
}

function ProductModal({ product, wardId, mode, onClose, onAdded }: {
  product: StoreProduct; wardId?: number; mode: StockMode; onClose: () => void; onAdded: () => void;
}) {
  // Pre-order and quiet stores both accept orders beyond the stock; only pre-order says so.
  const preorder = mode === 'preorder' || mode === 'quiet';
  const labelPreorder = mode === 'preorder';
  const cart = useStoreCart(wardId);
  const orderable = product.variants.filter(v => v.orderable);
  const [variant, setVariant] = useState<StoreVariant | null>(orderable.length === 1 ? orderable[0] : (product.has_variants ? null : product.variants[0]));
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const shopsForVariant = variant ? variant.shops : [];
  const [shopId, setShopId] = useState<number | null>(null);

  useEffect(() => {
    // Default pickup shop: the one with most stock for the chosen size
    if (!variant) { setShopId(null); return; }
    const best = [...variant.shops].sort((a, b) => b.quantity - a.quantity)[0];
    setShopId(best?.id ?? null);
    setQty(1);
  }, [variant]);

  const stockAtShop = variant?.shops.find(s => s.id === shopId)?.quantity ?? 0;
  // Enough stock at the chosen shop, or the store allows pre-orders
  const canAdd = !!variant && variant.orderable && qty >= 1 && (stockAtShop >= qty || preorder);

  const add = () => {
    if (!variant) return;
    cart.add({
      item_id: variant.id, quantity: qty,
      location_id: variant.shops.length > 1 && shopId ? shopId : undefined,
      product_id: product.id, name: product.name,
      label: product.has_variants ? variant.label : '',
      price: variant.price, image: product.images[0]?.url,
      shop_name: variant.shops.find(s => s.id === shopId)?.name || variant.shops[0]?.name,
    });
    onAdded();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="grid sm:grid-cols-2">
          <div className="bg-white border-b sm:border-b-0 sm:border-r border-slate-100 sm:rounded-l-3xl rounded-t-3xl sm:rounded-tr-none relative">
            <div className="aspect-square">
              {product.images[img]?.url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={product.images[img].url} alt={product.name} className="w-full h-full object-contain sm:rounded-l-3xl rounded-t-3xl sm:rounded-tr-none" />
                : <div className="w-full h-full flex items-center justify-center"><Package className="h-16 w-16 text-slate-300" /></div>}
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto">
                {product.images.map((im, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={im.id} src={im.url} alt="" onClick={() => setImg(i)}
                    className={`w-14 h-14 object-contain bg-white rounded-lg cursor-pointer border-2 ${i === img ? 'border-indigo-500' : 'border-transparent'}`} />
                ))}
              </div>
            )}
            <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-slate-600 sm:hidden"><X className="h-4 w-4" /></button>
          </div>
          <div className="p-5 sm:p-6 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">{product.category.name}</p>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{product.name}</h2>
              </div>
              <button onClick={onClose} className="hidden sm:block p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{naira(variant ? variant.price : product.price_min)}</p>
            {product.description && <p className="text-sm text-slate-600 mt-3 whitespace-pre-line">{product.description}</p>}

            {product.has_variants && (
              <div className="mt-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Choose an option</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map(v => (
                    <button key={v.id} disabled={!v.orderable} onClick={() => setVariant(v)}
                      className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                        variant?.id === v.id ? 'bg-indigo-600 text-white border-indigo-600'
                          : v.orderable ? 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                            : 'bg-slate-50 text-slate-300 border-slate-100 line-through cursor-not-allowed'}`}>
                      {v.label}{labelPreorder && !v.in_stock && v.orderable ? ' · pre-order' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {variant && shopsForVariant.length > 1 && (
              <div className="mt-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Collect at</p>
                <select value={shopId ?? ''} onChange={e => setShopId(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                  {shopsForVariant.map(s => (
                    <option key={s.id} value={s.id}>{s.name}{s.quantity > 0 || !labelPreorder ? '' : ' (pre-order)'}</option>
                  ))}
                </select>
              </div>
            )}
            {variant && shopsForVariant.length === 1 && (
              <p className="mt-3 text-sm text-slate-500 flex items-center gap-1.5"><Store className="h-4 w-4" /> Collect at {shopsForVariant[0].name}</p>
            )}
            {mode !== 'quiet' && variant && variant.in_stock && stockAtShop > 0 && stockAtShop <= 5 && (
              <p className="mt-2 text-xs font-semibold text-amber-600">Only {stockAtShop} left</p>
            )}
            {labelPreorder && variant && !variant.in_stock && variant.orderable && (
              <p className="mt-2 text-xs font-semibold text-amber-600">Out of stock — you can pre-order; you will be notified when it is ready.</p>
            )}

            <div className="mt-auto pt-5 flex items-center gap-3">
              <div className="flex items-center border border-slate-200 rounded-xl">
                <button onClick={() => setQty(q => Math.max(1, q - 1))} className="p-2.5 text-slate-500 hover:text-slate-800"><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center font-bold text-slate-800">{qty}</span>
                <button onClick={() => setQty(q => (!preorder && stockAtShop > 0 ? Math.min(stockAtShop, q + 1) : q + 1))}
                  className="p-2.5 text-slate-500 hover:text-slate-800"><Plus className="h-4 w-4" /></button>
              </div>
              <button onClick={add} disabled={!canAdd || !wardId}
                className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                <ShoppingCart className="h-4 w-4" /> {!variant ? 'Choose an option' : 'Add to cart'}
              </button>
            </div>
            {!wardId && <p className="text-xs text-rose-600 mt-2">Select a child at the top of the page first.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function CartDrawer({ wardId, wardName, imageFor, onClose }: { wardId?: number; wardName?: string; imageFor?: (itemId: number) => string | undefined; onClose: () => void }) {
  const cart = useStoreCart(wardId);
  const groups = useMemo(() => {
    const g: Record<string, { shop: string; lines: { line: typeof cart.lines[number]; index: number }[] }> = {};
    cart.lines.forEach((line, index) => {
      const k = line.shop_name || 'Shop';
      (g[k] ||= { shop: k, lines: [] }).lines.push({ line, index });
    });
    return Object.values(g);
  }, [cart.lines]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40" onClick={onClose}>
      <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><ShoppingCart className="h-5 w-5" /> Cart{wardName ? ` · ${wardName}` : ''}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.lines.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-16">Your cart is empty.</p>
          ) : groups.map(g => (
            <div key={g.shop}>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Store className="h-3.5 w-3.5" /> Collect at {g.shop}</p>
              <div className="space-y-2">
                {g.lines.map(({ line, index }) => (
                  <div key={`${line.item_id}-${line.location_id ?? ''}`} className="flex gap-3 border border-slate-100 rounded-xl p-2.5">
                    <div className="w-14 h-14 rounded-lg bg-slate-50 overflow-hidden shrink-0">
                      {(imageFor?.(line.item_id) || line.image)
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={imageFor?.(line.item_id) || line.image} alt="" className="w-full h-full object-contain bg-white" />
                        : <div className="w-full h-full flex items-center justify-center"><Package className="h-5 w-5 text-slate-300" /></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <p className="flex-1 text-sm font-semibold text-slate-800 truncate">{line.name}</p>
                        <button onClick={() => cart.remove(index)} title="Remove from cart"
                          className="p-1 -m-1 text-slate-400 hover:text-rose-600 shrink-0"><Trash2 className="h-4 w-4" /></button>
                      </div>
                      {line.label && <p className="text-xs text-slate-500">{line.label}</p>}
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center border border-slate-200 rounded-lg">
                          <button onClick={() => cart.setQty(index, line.quantity - 1)} className="p-1 text-slate-500"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-6 text-center text-sm font-bold">{line.quantity}</span>
                          <button onClick={() => cart.setQty(index, line.quantity + 1)} className="p-1 text-slate-500"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                        <span className="text-sm font-bold text-slate-900">{naira(line.price * line.quantity)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {cart.lines.length > 0 && (
          <div className="border-t border-slate-100 p-4 space-y-3">
            <div className="flex justify-between text-sm"><span className="text-slate-500">Total</span><span className="text-lg font-black text-slate-900">{naira(cart.total)}</span></div>
            {groups.length > 1 && (
              <p className="text-xs text-slate-500">You pay once. You will get a separate pickup code for each shop.</p>
            )}
            <Link href="/dashboard/parent/store/checkout"
              className="block w-full text-center py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm">Checkout</Link>
            <button onClick={cart.clear} className="w-full text-xs font-semibold text-slate-500 hover:text-rose-600">Empty cart</button>
          </div>
        )}
      </div>
    </div>
  );
}
