'use client';

/**
 * Opens the school's payment gateway (Paystack / Flutterwave inline, else a
 * redirect) for a gateway/initiate response, then verifies the payment.
 * Same flow as the Fund Wallet page.
 */
import { useEffect, useCallback } from 'react';
import { onlinePaymentAPI } from '@/lib/api';

declare global {
  interface Window {
    PaystackPop?: any;
    FlutterwaveCheckout?: any;
  }
}

function loadScript(id: string, src: string) {
  if (typeof document === 'undefined' || document.getElementById(id)) return;
  const s = document.createElement('script');
  s.id = id; s.src = src; s.async = true;
  document.body.appendChild(s);
}

export function useGatewayCheckout() {
  useEffect(() => {
    loadScript('paystack-script', 'https://js.paystack.co/v1/inline.js');
    loadScript('flutterwave-script', 'https://checkout.flutterwave.com/v3.js');
  }, []);

  /**
   * Resolves 'paid' after the gateway confirms and verify-live succeeds,
   * 'cancelled' if the parent closes the checkout, 'redirected' when sent away.
   */
  return useCallback((gatewayRes: any, amount: number, email: string): Promise<'paid' | 'cancelled' | 'redirected'> => {
    const ref = gatewayRes?.reference;
    const verify = async () => { await onlinePaymentAPI.verifyLive(ref); return 'paid' as const; };
    return new Promise((resolve, reject) => {
      const redirect = () => {
        if (gatewayRes?.payment_url) { window.location.href = gatewayRes.payment_url; resolve('redirected'); }
        else reject(new Error('The payment gateway did not return a checkout.'));
      };
      if (gatewayRes?.provider === 'paystack' && window.PaystackPop) {
        window.PaystackPop.setup({
          key: gatewayRes.public_key, email, amount: Math.round(amount * 100), ref,
          access_code: gatewayRes.access_code,
          onClose: () => resolve('cancelled'),
          callback: () => { verify().then(resolve, reject); },
        }).openIframe();
      } else if (gatewayRes?.provider === 'flutterwave' && window.FlutterwaveCheckout) {
        window.FlutterwaveCheckout({
          public_key: gatewayRes.public_key, tx_ref: ref, amount, currency: 'NGN',
          customer: { email },
          onclose: () => resolve('cancelled'),
          callback: () => { verify().then(resolve, reject); },
        });
      } else {
        redirect();
      }
    });
  }, []);
}
