'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { api } from '@/lib/api';

export interface Ward {
  id: number;
  first_name?: string;
  full_name?: string;
  last_name?: string;
  registration_number: string;
  image?: string;
  current_class_name?: string;
  current_class_section_name?: string;
  gender?: string;
}

interface WardContextType {
  wards: Ward[];
  selectedWard: Ward | null;
  setSelectedWard: (ward: Ward) => void;
  loading: boolean;
  refreshWards: (silent?: boolean) => Promise<void>;
}

const WardContext = createContext<WardContextType | undefined>(undefined);

export function WardProvider({ children }: { children: ReactNode }) {
  const [wards, setWards] = useState<Ward[]>([]);
  const [selectedWard, setSelectedWardState] = useState<Ward | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshWards = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get('/api/student/parents/my-wards/');
      const wardsList = response.data?.data || response.data || [];
      setWards(wardsList);

      const savedWardId = localStorage.getItem('selectedWardId');

      if (wardsList.length === 1) {
        // EXACTLY 1 WARD: Auto-select and bypass selection screen
        setSelectedWardState(wardsList[0]);
        localStorage.setItem('selectedWardId', String(wardsList[0].id));
      } else if (savedWardId) {
        // MULTIPLE WARDS: Try to restore previously selected
        const found = wardsList.find((w: Ward) => w.id === Number(savedWardId));
        setSelectedWardState(found || null);
      } else {
        // MULTIPLE WARDS & NO SAVED STATE: Force selection
        setSelectedWardState(null);
      }
    } catch (err: any) {
      const status = err?.response?.status;

      // Only redirect on 401 (real session death). Never on 403 —
      // 403 could be a gate block and redirecting causes a loop.
      if (status === 401) {
        localStorage.removeItem('selectedWardId');
        window.location.href = '/login';
        return;
      }

      console.error("Failed to fetch wards", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshWards();
  }, [refreshWards]);

  const setSelectedWard = (ward: Ward) => {
    setSelectedWardState(ward);
    localStorage.setItem('selectedWardId', String(ward.id));
  };

  return (
    <WardContext.Provider value={{ wards, selectedWard, setSelectedWard, loading, refreshWards }}>
      {children}
    </WardContext.Provider>
  );
}

export function useWard() {
  const context = useContext(WardContext);
  if (context === undefined) {
    throw new Error('useWard must be used within a WardProvider');
  }
  return context;
}

/** The child's first name: the server sends full_name ("ADA OBI"), not first_name. */
export function wardFirstName(w?: { first_name?: string; full_name?: string } | null): string {
  const raw = (w?.first_name || w?.full_name || '').trim().split(/\s+/)[0] || '';
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : '';
}

/** The child's full name in title case. */
export function wardFullName(w?: { first_name?: string; last_name?: string; full_name?: string } | null): string {
  const raw = (w?.full_name || `${w?.first_name ?? ''} ${w?.last_name ?? ''}`).trim();
  return raw.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
}
