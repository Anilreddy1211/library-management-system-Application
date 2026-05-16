import { useState, useEffect } from 'react';
import { useNavigate }          from 'react-router-dom';
import { paymentService }       from '../services/paymentService';
import { useToast }             from '../context/ToastContext';
import useRazorpay              from '../hooks/useRazorpay';
import LoadingSpinner           from '../components/common/LoadingSpinner';
import './PaymentPage.css';

/* ─────────────────────────────────────────────────────────────────────
   Payment Method definitions
   Online methods are channelled through Razorpay (which handles UPI,
   Cards, Net Banking, Wallets natively). Cash/Counter is informational
   only — the user pays at the library desk and an admin records it.
───────────────────────────────────────────────────────────────────── */
const PAYMENT_METHODS = [
  {
    id:    'upi',
    icon:  '📱',
    label: 'UPI',
    desc:  'Google Pay, PhonePe, Paytm, BHIM',
    color: '#4CAF50',
    tags:  ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'],
    online: true,
  },
  {
    id:    'card',
    icon:  '💳',
    label: 'Credit / Debit Card',
    desc:  'Visa, Mastercard, Rupay',
    color: '#1565C0',
    tags:  ['Visa', 'Mastercard', 'Rupay', 'Maestro'],
    online: true,
  },
  {
    id:    'netbanking',
    icon:  '🏦',
    label: 'Net Banking',
    desc:  'All major banks supported',
    color: '#6B1D1D',
    tags:  ['SBI', 'HDFC', 'ICICI', 'Axis', '+ more'],
    online: true,
  },
  {
    id:    'wallet',
    icon:  '👛',
    label: 'Wallets',
    desc:  'Paytm, Amazon Pay, Mobikwik',
    color: '#E65100',
    tags:  ['Paytm', 'Amazon Pay', 'Freecharge', 'Mobikwik'],
    online: true,
  },
  {
    id:    'cash',
    icon:  '💵',
    label: 'Cash at Library Counter',
    desc:  'Pay in person — admin will record your payment',
    color: '#2E7D32',
    tags:  ['Walk-in', 'Admin recorded', 'Instant clearance'],
    online: false,
  },
];

/* Razorpay method map — tells Razorpay which payment mode to pre-select */
const RAZORPAY_METHOD_MAP = {
  upi:        'upi',
  card:       'card',
  netbanking: 'netbanking',
  wallet:     'wallet',
};

const PaymentPage = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const { openCheckout } = useRazorpay();

  /* Load issue data stored by MyIssuesPage before navigating here */
  const [issueState] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('paymentState') || 'null'); }
    catch { return null; }
  });

  const [selectedMethod, setSelectedMethod] = useState('upi');  // default: UPI
  const [processing, setProcessing]         = useState(false);
  const [paid,       setPaid]               = useState(false);
  const [receipt,    setReceipt]            = useState(null);

  // Redirect immediately if no issue data
  useEffect(() => {
    if (!issueState) navigate('/my-issues', { replace: true });
  }, [issueState, navigate]);

  if (!issueState) return null;

  const { issue } = issueState;
  const overdueFine = issue.overdueFine  || 0;
  const lostFine    = issue.lostFine     || 0;
  const totalFine   = issue.totalFine    || (issue.daysOverdue || 0);
  const isLost      = issue.status === 'LOST';
  const method      = PAYMENT_METHODS.find(m => m.id === selectedMethod);

  /* ── Handle online payment via Razorpay ────────────────────── */
  const handleOnlinePayment = async () => {
    if (!method.online) return;
    setProcessing(true);

    try {
      // 1. Create order on backend (gets Razorpay order ID + key)
      const orderRes = await paymentService.createOrder(issue.id);
      const order    = orderRes.data.data;

      // 2. Open Razorpay checkout pre-set to the selected method
      await openCheckout({
        key:         order.keyId,
        amount:      order.amount,
        currency:    order.currency || 'INR',
        order_id:    order.razorpayOrderId,
        name:        'LibraryMS — Fine Payment',
        description: `${isLost ? 'Lost book' : 'Overdue'} fine: ${order.bookTitle}`,
        prefill:     { name: order.userName, email: order.userEmail },
        method:      RAZORPAY_METHOD_MAP[selectedMethod],  // pre-select method

        handler: async (rzpResponse) => {
          // 3. Verify signature on backend
          try {
            const verifyRes = await paymentService.verifyPayment({
              razorpayOrderId:   order.razorpayOrderId,
              razorpayPaymentId: rzpResponse.razorpay_payment_id,
              razorpaySignature: rzpResponse.razorpay_signature,
            });
            setReceipt(verifyRes.data.data);
            setPaid(true);
            sessionStorage.removeItem('paymentState');
            success('🎉 Payment successful! Your fine has been cleared.');
          } catch {
            toastError('Payment verification failed. Please contact support.');
          } finally {
            setProcessing(false);
          }
        },

        onDismiss: () => {
          setProcessing(false);
          toastError('Payment cancelled.');
        },
      });

    } catch (err) {
      toastError(err?.response?.data?.message || 'Failed to initiate payment. Try again.');
      setProcessing(false);
    }
  };

  /* ── Success receipt screen ────────────────────────────────── */
  if (paid && receipt) {
    const methodLabel = {
      RAZORPAY: 'Online (Razorpay)',
      CASH:     'Cash',
      WAIVED:   'Waived by Admin',
    }[receipt.method] || receipt.method;

    return (
      <div className="page-container fade-in">
        <div className="pay-success-wrap">
          <div className="pay-success-card card">

            <div className="pay-success-hero">
              <div className="pay-success-circle">✅</div>
              <h2>Payment Successful!</h2>
              <p>Your fine has been cleared. Your account is in good standing.</p>
            </div>

            <div className="pay-receipt">
              <div className="pay-receipt-header">Payment Receipt</div>
              {[
                { label: 'Book',       value: receipt.bookTitle },
                { label: 'Amount',     value: `₹${receipt.amount?.toFixed(2)}` },
                { label: 'Method',     value: methodLabel },
                { label: 'Status',     value: '✅ ' + receipt.status },
                { label: 'Payment ID', value: receipt.razorpayPaymentId || '—' },
                { label: 'Date',       value: receipt.paidAt
                  ? new Date(receipt.paidAt).toLocaleString('en-IN', {
                    day:'numeric', month:'short', year:'numeric',
                    hour:'2-digit', minute:'2-digit'
                  }) : '—'
                },
              ].map(({ label, value }) => (
                <div key={label} className="pay-receipt-row">
                  <span className="pay-receipt-label">{label}</span>
                  <span className="pay-receipt-value">{value || '—'}</span>
                </div>
              ))}
            </div>

            <div className="pay-success-actions">
              <button className="btn btn-outline" onClick={() => navigate('/my-issues')}>
                📖 My Issues
              </button>
              <button className="btn btn-primary" onClick={() => navigate('/payments/history')}>
                📋 View History
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Main payment page ─────────────────────────────────────── */
  return (
    <div className="page-container fade-in">

      {/* Back */}
      <button className="btn btn-ghost pay-back-btn" onClick={() => navigate(-1)}>
        ← Back to My Issues
      </button>

      <div className="pay-layout">

        {/* ── Left: Fine Summary ─────────────────────────── */}
        <div className="card pay-summary-card">

          <h2 className="pay-card-title">
            <span>📋</span> Fine Summary
          </h2>

          {/* Book info */}
          <div className="pay-book-box">
            <div className="pay-book-icon">{isLost ? '❌' : '📖'}</div>
            <div className="pay-book-info">
              <div className="pay-book-title">{issue.bookTitle}</div>
              <div className="pay-book-author">by {issue.bookAuthor}</div>
              {issue.bookIsbn && (
                <div className="pay-book-isbn">ISBN: {issue.bookIsbn}</div>
              )}
            </div>
          </div>

          {/* Status badge */}
          <div className="pay-status-row">
            <span className={`badge ${isLost ? 'badge-lost' : 'badge-overdue'}`}>
              {isLost ? '❌ Lost' : '⚠️ Overdue'}
            </span>
            {issue.daysOverdue > 0 && (
              <span className="pay-days-late">
                {issue.daysOverdue} day{issue.daysOverdue !== 1 ? 's' : ''} late
              </span>
            )}
          </div>

          {/* Fine breakdown */}
          <div className="pay-breakdown">
            <div className="pay-breakdown-title">Fine Breakdown</div>

            {overdueFine > 0 && (
              <div className="pay-breakdown-row">
                <div className="pay-breakdown-left">
                  <span className="pay-breakdown-icon">⏰</span>
                  <div>
                    <div className="pay-breakdown-label">Late Return Fine</div>
                    <div className="pay-breakdown-sub">
                      {issue.daysOverdue} day{issue.daysOverdue !== 1 ? 's' : ''} × ₹{issue.finePerDay || 1.00}/day
                    </div>
                  </div>
                </div>
                <span className="pay-breakdown-amount text-danger">
                  ₹{overdueFine.toFixed(2)}
                </span>
              </div>
            )}

            {lostFine > 0 && (
              <div className="pay-breakdown-row">
                <div className="pay-breakdown-left">
                  <span className="pay-breakdown-icon">📕</span>
                  <div>
                    <div className="pay-breakdown-label">Lost Book Price</div>
                    <div className="pay-breakdown-sub">
                      Replacement cost of book
                    </div>
                  </div>
                </div>
                <span className="pay-breakdown-amount text-danger">
                  ₹{lostFine.toFixed(2)}
                </span>
              </div>
            )}

            <div className="pay-breakdown-total">
              <span className="pay-total-label">Total Fine</span>
              <span className="pay-total-amount">₹{totalFine.toFixed(2)}</span>
            </div>
          </div>

          {/* Info notes */}
          <div className="pay-info-notes">
            <div className="pay-info-note">
              <span>🔒</span>
              <span>All online payments are secured by Razorpay with 256-bit SSL.</span>
            </div>
            {method?.id === 'cash' && (
              <div className="pay-info-note pay-info-cash">
                <span>💵</span>
                <span>Visit the library counter with this fine amount. An admin will record your payment.</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Payment Methods ─────────────────────── */}
        <div className="card pay-methods-card">

          <h2 className="pay-card-title">
            <span>💳</span> Choose Payment Method
          </h2>

          <div className="pay-methods-list">
            {PAYMENT_METHODS.map(m => (
              <button
                key={m.id}
                className={`pay-method-btn ${selectedMethod === m.id ? 'selected' : ''}`}
                onClick={() => setSelectedMethod(m.id)}
                style={selectedMethod === m.id ? { '--method-color': m.color } : {}}
              >
                <div className="pay-method-left">
                  <div
                    className="pay-method-icon"
                    style={{ background: selectedMethod === m.id ? `${m.color}18` : 'var(--clr-bg)' }}
                  >
                    {m.icon}
                  </div>
                  <div>
                    <div className="pay-method-name">{m.label}</div>
                    <div className="pay-method-desc">{m.desc}</div>
                  </div>
                </div>
                <div className="pay-method-radio">
                  <div className={`pay-radio-dot ${selectedMethod === m.id ? 'active' : ''}`} />
                </div>
              </button>
            ))}
          </div>

          {/* Accepted logos for selected method */}
          {method && method.online && (
            <div className="pay-method-tags">
              {method.tags.map(tag => (
                <span key={tag} className="pay-method-tag">{tag}</span>
              ))}
            </div>
          )}

          {/* Amount summary */}
          <div className="pay-amount-box">
            <div className="pay-amount-label">Amount Due</div>
            <div className="pay-amount-value">₹{totalFine.toFixed(2)}</div>
          </div>

          {/* Pay button — online methods */}
          {method?.online && (
            <button
              className="btn-pay-now"
              onClick={handleOnlinePayment}
              disabled={processing}
            >
              {processing ? (
                <span className="btn-loading">
                  <span className="btn-spinner" />
                  Processing…
                </span>
              ) : (
                <>
                  {method.icon} Pay ₹{totalFine.toFixed(2)} via {method.label}
                </>
              )}
            </button>
          )}

          {/* Cash instruction — counter payment */}
          {method?.id === 'cash' && (
            <div className="pay-cash-instruction">
              <div className="pay-cash-step">
                <div className="pay-cash-step-num">1</div>
                <div>Note the fine amount: <strong>₹{totalFine.toFixed(2)}</strong></div>
              </div>
              <div className="pay-cash-step">
                <div className="pay-cash-step-num">2</div>
                <div>Visit the library counter and mention transaction ID <strong>#{issue.id}</strong></div>
              </div>
              <div className="pay-cash-step">
                <div className="pay-cash-step-num">3</div>
                <div>Pay the exact amount. The admin will mark your fine as paid.</div>
              </div>
              <button
                className="btn btn-outline btn-cash-back"
                onClick={() => navigate('/my-issues')}
              >
                Go to My Issues
              </button>
            </div>
          )}

          {/* Security note */}
          {method?.online && (
            <p className="pay-secure-note">
              🔒 Secured by Razorpay &nbsp;·&nbsp; PCI DSS Compliant &nbsp;·&nbsp; 256-bit SSL
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
