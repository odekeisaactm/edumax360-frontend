'use client';

/**
 * Store cart, kept per child in this browser (localStorage) so a parent can
 * build a cart, look around and come back. Lines carry display snapshots;
 * the server re-checks price and stock when the order is placed.
 */
import { useCallback, useEffect, useState } from 'react';

export interface StoreCartLine {
  item_id: number;
  quantity: number;
  location_id?: number;      // chosen pickup shop (only when the product is in several)
  product_id: number;
  name: string;              // product name
  label: string;             // variant label e.g. "M" ('' when no variants)
  price: number;
  image?: string;
  shop_name?: string;
}

const EVENT = 'store-cart-changed';
const keyFor = (wardId?: number | null) => `store_cart_${wardId ?? 'none'}`;

function read(wardId?: number | null): StoreCartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(keyFor(wardId));
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function write(wardId: number | null | undefined, lines: StoreCartLine[]) {
  try { localStorage.setItem(keyFor(wardId), JSON.stringify(lines)); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** Move a cart to another child (checkout "Ordering for"): lines merge into theirs. */
export function moveCart(fromWard: number, toWard: number) {
  if (fromWard === toWard) return;
  const merged = read(toWard);
  for (const line of read(fromWard)) {
    const i = merged.findIndex(l => l.item_id === line.item_id && (l.location_id ?? null) === (line.location_id ?? null));
    if (i >= 0) merged[i] = { ...merged[i], quantity: merged[i].quantity + line.quantity };
    else merged.push(line);
  }
  write(toWard, merged);
  write(fromWard, []);
}

export function useStoreCart(wardId?: number | null) {
  const [lines, setLines] = useState<StoreCartLine[]>([]);

  useEffect(() => {
    setLines(read(wardId));
    const sync = () => setLines(read(wardId));
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, [wardId]);

  const save = useCallback((next: StoreCartLine[]) => { write(wardId, next); setLines(next); }, [wardId]);

  const add = useCallback((line: StoreCartLine) => {
    const cur = read(wardId);
    const i = cur.findIndex(l => l.item_id === line.item_id && (l.location_id ?? null) === (line.location_id ?? null));
    if (i >= 0) cur[i] = { ...cur[i], quantity: cur[i].quantity + line.quantity };
    else cur.push(line);
    save(cur);
  }, [wardId, save]);

  const setQty = useCallback((index: number, quantity: number) => {
    const cur = read(wardId);
    if (!cur[index]) return;
    if (quantity <= 0) cur.splice(index, 1);
    else cur[index] = { ...cur[index], quantity };
    save(cur);
  }, [wardId, save]);

  const remove = useCallback((index: number) => {
    const cur = read(wardId);
    cur.splice(index, 1);
    save(cur);
  }, [wardId, save]);

  const clear = useCallback(() => save([]), [save]);

  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const total = lines.reduce((s, l) => s + l.quantity * l.price, 0);

  return { lines, add, setQty, remove, clear, count, total };
}
