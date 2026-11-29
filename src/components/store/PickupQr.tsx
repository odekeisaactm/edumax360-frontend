'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { pickupQrText } from '@/lib/store.service';

/** The QR the shop scans at pickup. Encodes "STORE:<pickup code>". */
export default function PickupQr({ code, size = 168 }: { code: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(pickupQrText(code), { margin: 1, width: size * 2, errorCorrectionLevel: 'M' })
      .then(url => { if (alive) setSrc(url); })
      .catch(() => { if (alive) setSrc(null); });
    return () => { alive = false; };
  }, [code, size]);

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
