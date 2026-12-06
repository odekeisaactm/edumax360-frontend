/**
 * Online store API (parents order from home, collect at the school shop).
 * Backend: /api/inventory/store/* plus product pictures, variants and shop assignment.
 */
import api from './api';

const unwrap = (response: any) => {
  const d = response?.data;
  if (d?.success && d.data !== undefined) return d.data;
  if (d?.results?.success && d.results.data !== undefined) {
    return { count: d.count, next: d.next, previous: d.previous, results: d.results.data };
  }
  return d;
};

// ── Types ───────────────────────────────────────────────────────────────────

export interface StoreShopStock { id: number; name: string; quantity: number }

export interface StoreVariant {
  id: number;
  name: string;
  label: string;
  attributes: Record<string, string>;
  price: number;
  in_stock: boolean;
  orderable: boolean;
  shops: StoreShopStock[];
}

export interface StoreProduct {
  id: number;
  name: string;
  description: string;
  category: { id: number; name: string };
  images: { id: number; url: string }[];
  price_min: number;
  price_max: number;
  has_variants: boolean;
  in_stock: boolean;
  variants: StoreVariant[];
}

export interface StoreSettings {
  out_of_stock: 'hide' | 'show' | 'preorder' | 'quiet';
  /** e.g. "Uniform Store"; defaults to "School Store" */
  store_name?: string;
  order_expiry_minutes: number;
  notice: string;
  allow_wallet: boolean;
}

export interface StoreCatalogue {
  products: StoreProduct[];
  categories: { id: number; name: string }[];
  shops: { id: number; name: string }[];
  settings: StoreSettings;
}

export interface StoreOrderItem {
  id: number; item: number; item_name: string; attributes: Record<string, string>;
  quantity: string; unit_price: string; line_total: string;
}

export type StorePartStatus = 'awaiting_payment' | 'awaiting_stock' | 'preparing' | 'ready' | 'collected' | 'cancelled';

export interface StoreOrderPart {
  id: number;
  location: number;
  location_name: string;
  pickup_code: string;
  status: StorePartStatus;
  status_display: string;
  subtotal: string;
  ready_at: string | null;
  collected_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  refunded_amount: string;
  items: StoreOrderItem[];
}

export type StoreOrderStatus = 'pending_payment' | 'paid' | 'completed' | 'cancelled' | 'expired';

export interface StoreOrder {
  id: number;
  reference: string;
  student: number;
  student_name: string;
  status: StoreOrderStatus;
  status_display: string;
  payment_method: 'online' | 'wallet';
  payment_method_display: string;
  total_amount: string;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string;
  parts: StoreOrderPart[];
  /** How the pickup code is drawn for the shop's scanner (store setting) */
  pickup_code_type?: 'qr' | 'barcode';
}

/** Staff view of one shop's part of an order */
export interface StaffStorePart extends StoreOrderPart {
  order_id: number;
  order_reference: string;
  order_status: StoreOrderStatus;
  payment_method: 'online' | 'wallet';
  paid_at: string | null;
  student_name: string;
  student_class: string | null;
  parent_name: string;
  collected_by_name: string | null;
}

export interface CartLine { item_id: number; quantity: number; location_id?: number }

// ── Parent ──────────────────────────────────────────────────────────────────

export const storeAPI = {
  catalogue: async (): Promise<StoreCatalogue> =>
    unwrap(await api.get('/api/inventory/store/catalogue/')),

  wallet: async (studentId: number): Promise<{ student: number; canteen_balance: string }> =>
    unwrap(await api.get('/api/inventory/store/wallet/', { params: { student: studentId } })),

  placeOrder: async (data: {
    student: number; payment_method: 'online' | 'wallet'; lines: CartLine[]; email?: string;
  }): Promise<StoreOrder> => unwrap(await api.post('/api/inventory/store/orders/', data)),

  orders: async (params?: { student?: number; status?: string; page?: number; page_size?: number })
    : Promise<{ count: number; results: StoreOrder[] }> => {
    const d = unwrap(await api.get('/api/inventory/store/orders/', { params }));
    return Array.isArray(d) ? { count: d.length, results: d } : d;
  },

  order: async (id: number): Promise<StoreOrder> =>
    unwrap(await api.get(`/api/inventory/store/orders/${id}/`)),

  cancel: async (id: number): Promise<StoreOrder> =>
    unwrap(await api.post(`/api/inventory/store/orders/${id}/cancel/`)),

  /** Start (or retry) the online payment for an unpaid order. Returns the gateway checkout details. */
  startPayment: async (order: StoreOrder, email?: string): Promise<any> => {
    const r = await api.post('/api/finance/online-transactions/initiate/', {
      payment_type: 'store_order', payment_id: order.id, amount: order.total_amount, email,
    });
    return r.data;
  },

  /** Ask the server to confirm a payment with the gateway (also works with the order reference). */
  verifyPayment: async (reference: string): Promise<any> => {
    const r = await api.post('/api/finance/online-transactions/verify-live/', { reference });
    return r.data;
  },
};

// ── Staff: orders ───────────────────────────────────────────────────────────

export const storeAdminAPI = {
  parts: async (params?: Record<string, any>): Promise<{ count: number; results: StaffStorePart[] }> => {
    const d = unwrap(await api.get('/api/inventory/store/admin/parts/', { params }));
    return Array.isArray(d) ? { count: d.length, results: d } : d;
  },
  lookup: async (code: string): Promise<StaffStorePart> =>
    unwrap(await api.get('/api/inventory/store/admin/parts/lookup/', { params: { code } })),
  collect: async (id: number): Promise<StaffStorePart> =>
    unwrap(await api.post(`/api/inventory/store/admin/parts/${id}/collect/`)),
  markReady: async (id: number): Promise<StaffStorePart> =>
    unwrap(await api.post(`/api/inventory/store/admin/parts/${id}/ready/`)),
  cancel: async (id: number, reason: string): Promise<StaffStorePart> =>
    unwrap(await api.post(`/api/inventory/store/admin/parts/${id}/cancel/`, { reason })),
  summary: async (): Promise<Record<string, number>> =>
    unwrap(await api.get('/api/inventory/store/admin/summary/')),
};

// ── Staff: products ─────────────────────────────────────────────────────────

export const storeProductAPI = {
  uploadImages: async (itemId: number, files: File[]): Promise<{ id: number; url: string }[]> => {
    const fd = new FormData();
    files.forEach(f => fd.append('image', f));
    return unwrap(await api.post(`/api/inventory/items/${itemId}/images/`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }));
  },
  deleteImage: async (imageId: number): Promise<void> => {
    await api.delete(`/api/inventory/items/images/${imageId}/`);
  },
  createVariants: async (itemId: number, variants: { attributes: Record<string, string>; price?: number | null; barcode?: string }[])
    : Promise<{ id: number; name: string; attributes: Record<string, string> }[]> =>
    unwrap(await api.post(`/api/inventory/items/${itemId}/variants/`, { variants })),
  shopProducts: async (locationId: number): Promise<{
    item_id: number; name: string; category: string; quantity: string; price: string; show_online: boolean; is_active: boolean; variant_of?: number | null; variant_of_name?: string | null; has_options?: boolean;
  }[]> => unwrap(await api.get(`/api/inventory/locations/${locationId}/products/`)),
  assignToShop: async (locationId: number, data: { item_ids?: number[]; category_id?: number }): Promise<{ assigned: number }> =>
    unwrap(await api.post(`/api/inventory/locations/${locationId}/products/`, data)),
  removeFromShop: async (locationId: number, itemId: number): Promise<void> => {
    await api.delete(`/api/inventory/locations/${locationId}/products/${itemId}/`);
  },
};

// ── Helpers ─────────────────────────────────────────────────────────────────

export const naira = (v: string | number | null | undefined): string => {
  const n = typeof v === 'string' ? parseFloat(v) : (v ?? 0);
  return '₦' + (isNaN(n as number) ? 0 : (n as number)).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

/** Text encoded in each pickup QR. The shop scanner reads "STORE:<code>". */
export const pickupQrText = (code: string) => `STORE:${code}`;

export const PART_STATUS_STYLE: Record<StorePartStatus, string> = {
  awaiting_payment: 'bg-slate-100 text-slate-600',
  awaiting_stock: 'bg-amber-100 text-amber-800',
  preparing: 'bg-sky-100 text-sky-800',
  ready: 'bg-emerald-100 text-emerald-800',
  collected: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-rose-100 text-rose-700',
};
