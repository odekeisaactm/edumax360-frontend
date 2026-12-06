'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { pickupQrText } from '@/lib/store.service';
import { getApiUrl } from '@/lib/getApiUrl';

/**
 * The pickup code the shop scans. The store setting picks the form:
 *  - 'qr'      : QR of "STORE:<code>" (2D scanners, phone cameras), drawn here
 *  - 'barcode' : Code 128 of the code (any scanner, incl. 1D laser), drawn by the server
 * The till accepts both.
 */
export default function PickupQr({ code, size = 168, kind = 'qr' }: { code: string; size?: number; kind?: 'qr' | 'barcode' }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (kind !== 'qr') return;
    let alive = true;
    QRCode.toDataURL(pickupQrText(code), { margin: 1, width: size * 2, errorCorrectionLevel: 'M' })
      .then(url => { if (alive) setSrc(url); })
      .catch(() => { if (alive) setSrc(null); });
    return () => { alive = false; };
  }, [code, size, kind]);

  if (kind === 'barcode') {
    return (
      <div className="flex flex-col items-center gap-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${getApiUrl()}/api/inventory/store/pickup-code/${encodeURIComponent(code)}/barcode.png`}
          alt={`Pickup barcode ${code}`} className="rounded-lg bg-white p-1 max-w-[260px] w-full h-auto" />
        <span className="font-mono text-base font-bold tracking-[0.25em] text-slate-900">{code}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Pickup QR ${code}`} width={size} height={size} className="rounded-lg bg-white p-1" />
      ) : (
        <div style={{ width: size, height: size }} className="rounded-lg bg-slate-100 animate-pulse" />
      )}
      <span className="font-mono text-base font-bold tracking-[0.25em] text-slate-900">{code}</span>
    </div>
  );
}
