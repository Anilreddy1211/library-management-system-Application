import api from './api';

export const paymentService = {
  /** Create Razorpay order for a fine */
  createOrder: (issuedBookId) =>
    api.post('/payments/create-order', { issuedBookId }),

  /** Verify payment after Razorpay checkout completes */
  verifyPayment: (data) =>
    api.post('/payments/verify', data),

  /** Get current user's payment history */
  getMyPayments: (params) =>
    api.get('/payments/my', { params }),

  /** Get single payment */
  getPaymentById: (id) =>
    api.get(`/payments/${id}`),

  // ─── Admin ───────────────────────────────────────────────────

  /** Admin: all payments with optional status filter */
  getAllPayments: (params) =>
    api.get('/payments', { params }),

  /** Admin: payment stats (revenue, counts) */
  getPaymentStats: () =>
    api.get('/payments/stats'),

  /** Admin: record cash payment */
  recordCashPayment: (issuedBookId, notes = '') =>
    api.post('/payments/cash', { issuedBookId, notes }),

  /** Admin: waive fine */
  waiveFine: (issuedBookId, notes = '') =>
    api.put(`/payments/waive/${issuedBookId}`, null, { params: { notes } }),
};
