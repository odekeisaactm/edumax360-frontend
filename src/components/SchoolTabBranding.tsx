'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

/**
 * Keeps the tab icon in step with the school's logo after it changes in School
 * Settings (the server sets the first title and icon; this updates them live
 * without a reload). Pages that set their own document.title are left alone.
 */
export default function SchoolTabBranding() {
  const { schoolInfo } = useAuth();

  useEffect(() => {
    const logo: string | undefined = schoolInfo?.logo;
    if (!logo) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (link.href !== logo) link.href = logo;
  }, [schoolInfo?.logo]);

  return null;
}
