/**
 * Paystack / Flutterwave inline checkout, shared by the store pages.
 * Same flow as the wallet-funding page: the server starts the payment
 * (initiate), the gateway popup collects it, then the server verifies it.
 */
declare global {
  interface Window {
    PaystackPop?: any;
    FlutterwaveCheckout?: any;
  }
}

export function loadGatewayScripts() {
  if (typeof document === 'undefined') return;
  if (!document.getElementById('paystack-script')) {
    const s = document.createElement('script');
    s.id = 'paystack-script';
    s.src = 'https://js.paystack.co/v1/inline.js';
    s.async = true;
    document.body.appendChild(s);
  }
  if (!document.getElementById('flutterwave-script')) {
    const s = document.createElement('script');
    s.id = 'flutterwave-script';
    s.src = 'https://checkout.flutterwave.com/v3.js';
    s.async = true;
    document.body.appendChild(s);
  }
}

/**
 * Opens the gateway popup. onPaid gets the gateway reference to verify;
 * onClosed fires if the parent closes the popup without paying.
 * Falls back to the gateway's hosted page if the popup script is missing.
 */
export function openGatewayCheckout(
  res: any, amount: number, email: string,
  onPaid: (reference: string) => void, onClosed: () => void,
) {
  const ref = res?.reference;
  if (res?.provider === 'paystack' && window.PaystackPop) {
    window.PaystackPop.setup({
      key: res.public_key, email, amount: Math.round(amount * 100), ref,
      access_code: res.access_code,
      onClose: onClosed,
      callback: () => onPaid(ref),
    }).openIframe();
    return;
  }
  if (res?.provider === 'flutterwave' && window.FlutterwaveCheckout) {
    window.FlutterwaveCheckout({
      public_key: res.public_key, tx_ref: ref, amount, currency: 'NGN',
      customer: { email },
      onclose: onClosed,
      callback: () => onPaid(ref),
    });
    return;
  }
  if (res?.payment_url) {
    window.location.href = res.payment_url;
    return;
  }
  throw new Error('The payment gateway did not return checkout details.');
}
