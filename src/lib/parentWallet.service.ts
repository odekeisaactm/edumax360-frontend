/**
 * Parent's own wallet (funded online only), transfers to/from wards,
 * and the per-ward daily tuckshop limit. Backend: finance/parent_wallet_views.py
 */
import { api } from '@/lib/api';

export interface ParentWalletWard {
  id: number;
  name: string;
  canteen_balance: string;
  fee_balance: string;
  canteen_daily_limit: string | null;
  spent_today: string;
}

export interface ParentWalletSummary {
  balance: string;
  wards: ParentWalletWard[];
}

export interface ParentWalletMovement {
  id: number;
  type: 'funding' | 'to_ward' | 'from_ward' | 'adjustment';
  type_display: string;
  amount: string;
  balance_after: string;
  ward: string | null;
  wallet: 'canteen' | 'fee' | null;
  reference: string;
  reason: string;
  created_at: string;
}

const BASE = '/api/finance/parent-wallet';
const unwrap = (r: any) => (r?.data?.data !== undefined ? r.data.data : r?.data);

export const parentWalletAPI = {
  summary: async (): Promise<ParentWalletSummary> => unwrap(await api.get(`${BASE}/`)),

  /** Creates a pending top-up; pay it with onlinePaymentAPI.initiate({payment_type: 'parent_funding'}) */
  startFunding: async (amount: number): Promise<{ id: number; reference: string; amount: string }> =>
    unwrap(await api.post(`${BASE}/fund/`, { amount })),

  transfer: async (payload: { student: number; wallet: 'canteen' | 'fee'; amount: number; direction: 'to_ward' | 'from_ward' }) =>
    (await api.post(`${BASE}/transfer/`, payload)).data as { data: { balance: string }; message: string },

  setDailyLimit: async (student: number, limit: number | null) =>
    (await api.post(`${BASE}/daily-limit/`, { student, limit: limit ?? '' })).data as { data: { limit: string | null }; message: string },

  history: async (page = 1): Promise<{ count: number; rows: ParentWalletMovement[] }> => {
    const r = (await api.get(`${BASE}/history/`, { params: { page } })).data;
    return { count: r?.count ?? 0, rows: r?.results?.data ?? r?.data ?? [] };
  },

  /** Staff, read only */
  forParent: async (parentId: number): Promise<{ balance: string; pending_fundings: number; recent: ParentWalletMovement[] }> =>
    unwrap(await api.get(`${BASE}/parents/${parentId}/`)),
};

export const naira = (v: string | number | null | undefined) => {
  const n = Number(v ?? 0);
  return '₦' + (isNaN(n) ? 0 : n).toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

export function errText(e: any): string {
  const d = e?.response?.data;
  return d?.message || d?.detail || d?.error || e?.message || 'Something went wrong.';
}
