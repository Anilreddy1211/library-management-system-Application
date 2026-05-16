import { useState, useEffect, useCallback } from 'react';
import { paymentService } from '../services/paymentService';
import { useToast }        from '../context/ToastContext';
import Pagination          from '../components/common/Pagination';
import LoadingSpinner      from '../components/common/LoadingSpinner';
import './PaymentHistoryPage.css';

const methodIcon = {
  RAZORPAY: '💳',
  CASH: '💵',
  WAIVED: '🎁'
};

const methodLabel = {
  RAZORPAY: 'Online (Razorpay)',
  CASH: '💵 Cash',
  WAIVED: '🎁 Waived by Admin'
};

const statusColor = {
  SUCCESS: 'var(--clr-success)',
  PENDING: 'var(--clr-warning)',
  FAILED: 'var(--clr-danger)',
  REFUNDED: 'var(--clr-text-3)'
};
const PaymentHistoryPage = () => {
  const { error: toastError } = useToast();
  const [payments,   setPayments]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 0, totalElements: 0, size: 10 });

  const fetchPayments = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res  = await paymentService.getMyPayments({ page, size: pagination.size });
      const data = res.data.data;
      setPayments(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch {
      toastError('Failed to load payment history.');
    } finally {
      setLoading(false);
    }
  }, [pagination.size]);

  useEffect(() => { fetchPayments(0); }, []);

  const fmt = (d) => d ? new Date(d).toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—';

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Payment History</h1>
        <p>{pagination.totalElements} payment{pagination.totalElements !== 1 ? 's' : ''} recorded</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading payments…" />
        </div>
      ) : payments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💳</div>
          <h3>No payments yet</h3>
          <p>Your fine payment records will appear here once you make a payment.</p>
        </div>
      ) : (
        <>
          <div className="payments-list">
            {payments.map(payment => (
              <div key={payment.id} className="payment-record card">
                <div className="payment-record-icon">
                  {methodIcon[payment.method] || '💳'}
                </div>

                <div className="payment-record-body">
                  <div className="payment-record-top">
                    <div>
                      <div className="payment-record-book">{payment.bookTitle}</div>
                      <div className="payment-record-author" style={{ fontSize: '0.82rem', color: 'var(--clr-text-2)' }}>
                        by {payment.bookAuthor}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="payment-record-amount">₹{payment.amount?.toFixed(2)}</div>
                      <div style={{ marginTop: 4 }}>
                        <span className="payment-status-badge" style={{ background: `${statusColor[payment.status]}18`, color: statusColor[payment.status] }}>
                          {payment.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="payment-record-meta">
                    <span>{methodLabel[payment.method] || payment.method}</span>
                    <span className="meta-sep">·</span>
                    <span>{fmt(payment.paidAt || payment.createdAt)}</span>
                    {payment.razorpayPaymentId && (
                      <>
                        <span className="meta-sep">·</span>
                        <span className="payment-id" title={payment.razorpayPaymentId}>
                          {payment.razorpayPaymentId.slice(0, 16)}…
                        </span>
                      </>
                    )}
                    {payment.notes && (
                      <>
                        <span className="meta-sep">·</span>
                        <span className="payment-notes">{payment.notes}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchPayments} />
        </>
      )}
    </div>
  );
};

export default PaymentHistoryPage;
