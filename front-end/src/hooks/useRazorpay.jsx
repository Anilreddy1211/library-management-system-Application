import { useCallback } from 'react';

/**
 * useRazorpay — lazily loads the Razorpay checkout SDK and returns openCheckout().
 *
 * Supported options.method values (pre-selects tab in Razorpay modal):
 *   'upi', 'card', 'netbanking', 'wallet'
 *   (null / undefined → Razorpay shows all methods, defaulting to recommended)
 */
const useRazorpay = () => {

  const loadScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) { resolve(true); return; }
      const script = document.createElement('script');
      script.src    = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload  = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  /**
   * @param {object} options
   * @param {string}   options.key          — Razorpay public key (rzp_live_... or rzp_test_...)
   * @param {number}   options.amount       — Fine amount in INR (converted to paise internally)
   * @param {string}   options.currency     — 'INR'
   * @param {string}   options.order_id     — Razorpay order ID from backend
   * @param {string}   options.name         — Merchant name shown in modal header
   * @param {string}   options.description  — Transaction description
   * @param {object}   options.prefill      — { name, email, contact }
   * @param {string}   options.method       — Pre-selected tab: 'upi'|'card'|'netbanking'|'wallet'
   * @param {Function} options.handler      — Called with Razorpay response on success
   * @param {Function} options.onDismiss    — Called when user closes the modal
   */
  const openCheckout = useCallback(async (options) => {
    const loaded = await loadScript();
    if (!loaded) {
      throw new Error(
        'Razorpay SDK failed to load. Please check your internet connection and try again.'
      );
    }

    // Build config — only include 'method' if a valid value is passed
    const config = {
      key:         options.key,
      amount:      Math.round((options.amount || 0) * 100), // INR → paise
      currency:    options.currency || 'INR',
      order_id:    options.order_id,
      name:        options.name        || 'LibraryMS',
      description: options.description || 'Library Fine Payment',
      prefill: {
        name:    options.prefill?.name    || '',
        email:   options.prefill?.email   || '',
        contact: options.prefill?.contact || '',
      },
      theme: { color: '#6B1D1D' }, // library mahogany
      modal: {
        backdropclose: false,
        escape:        true,
        ondismiss: () => options.onDismiss?.(),
      },
      handler: (response) => options.handler?.(response),
    };

    // Pre-select payment method tab if specified
    if (options.method && ['upi', 'card', 'netbanking', 'wallet'].includes(options.method)) {
      config.config = {
        display: {
          defaultBlock: options.method,
          blocks: {
            utib: { name: 'Pay via UPI', instruments: [{ method: 'upi' }] },
          },
          sequence: [options.method, 'card', 'netbanking', 'wallet', 'upi'].filter(
            (v, i, a) => a.indexOf(v) === i
          ),
          preferences: { show_default_blocks: true },
        },
      };
    }

    const rzp = new window.Razorpay(config);

    // Handle payment failure
    rzp.on('payment.failed', (response) => {
      console.error('Razorpay payment failed:', response.error);
      options.onDismiss?.();
    });

    rzp.open();
  }, []);

  return { openCheckout };
};

export default useRazorpay;
