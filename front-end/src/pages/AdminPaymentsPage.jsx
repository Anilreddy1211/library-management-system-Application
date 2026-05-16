import { useState, useEffect, useCallback } from 'react';
import { paymentService } from '../services/paymentService';
import { useToast }        from '../context/ToastContext';
import Pagination          from '../components/common/Pagination';
import LoadingSpinner      from '../components/common/LoadingSpinner';
import Modal               from '../components/common/Modal';
import './AdminPaymentsPage.css';

const STATUS_OPTS = [
  { value: '',         label: 'All'      },
  { value: 'PENDING',  label: 'Pending'  },
  { value: 'SUCCESS',  label: 'Success'  },
  { value: 'FAILED',   label: 'Failed'   },
  { value: 'REFUNDED', label: 'Refunded' },
];
const methodIcon  = { RAZORPAY: '💳', CASH: '💵', WAIVED: '🎁' };
const statusColor = {
  SUCCESS: 'var(--clr-success)', PENDING: 'var(--clr-warning)',
  FAILED:  'var(--clr-danger)',  REFUNDED: 'var(--clr-text-3)',
};

const AdminPaymentsPage = () => {
  const { success, error: toastError } = useToast();
  const [payments,    setPayments]    = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [pagination,  setPagination]  = useState({ page: 0, totalPages: 0, totalElements: 0, size: 15 });

  // Cash payment modal
  const [showCashModal,  setShowCashModal]  = useState(false);
  const [cashIssueId,    setCashIssueId]    = useState('');
  const [cashNotes,      setCashNotes]      = useState('');
  const [cashProcessing, setCashProcessing] = useState(false);

  // Waive modal
  const [showWaiveModal,  setShowWaiveModal]  = useState(false);
  const [waiveIssueId,    setWaiveIssueId]    = useState('');
  const [waiveNotes,      setWaiveNotes]      = useState('');
  const [waiveProcessing, setWaiveProcessing] = useState(false);

  const fetchPayments = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        paymentService.getAllPayments({ status: statusFilter || undefined, page, size: pagination.size }),
        paymentService.getPaymentStats(),
      ]);
      const data = pRes.data.data;
      setPayments(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
      setStats(sRes.data.data);
    } catch {
      toastError('Failed to load payment data.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, pagination.size]);

  useEffect(() => { fetchPayments(0); }, [statusFilter]);

  const handleCashPayment = async () => {
    if (!cashIssueId) return;
    setCashProcessing(true);
    try {
      await paymentService.recordCashPayment(Number(cashIssueId), cashNotes);
      success('Cash payment recorded successfully.');
      setShowCashModal(false); setCashIssueId(''); setCashNotes('');
      fetchPayments(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Failed to record cash payment.');
    } finally {
      setCashProcessing(false);
    }
  };

  const handleWaiveFine = async () => {
    if (!waiveIssueId) return;
    setWaiveProcessing(true);
    try {
      await paymentService.waiveFine(Number(waiveIssueId), waiveNotes);
      success('Fine waived successfully.');
      setShowWaiveModal(false); setWaiveIssueId(''); setWaiveNotes('');
      fetchPayments(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Failed to waive fine.');
    } finally {
      setWaiveProcessing(false);
    }
  };

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—';

  return (
    <div className="page-container fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div className="page-header" style={{ margin: 0 }}>
          <h1>Payment Management</h1>
          <p>{pagination.totalElements} total payment records</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowCashModal(true)}>💵 Record Cash</button>
          <button className="btn btn-accent btn-sm"  onClick={() => setShowWaiveModal(true)}>🎁 Waive Fine</button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid" style={{ marginBottom: 28 }}>
          {[
            { icon: '💰', label: 'Total Revenue',  value: `₹${(stats.totalRevenue || 0).toFixed(2)}`, color: 'success'  },
            { icon: '✅', label: 'Successful',      value: stats.successfulPayments, color: 'success'  },
            { icon: '⏳', label: 'Pending',         value: stats.pendingPayments,    color: 'warning'  },
            { icon: '📊', label: 'Total Payments',  value: stats.totalPayments,      color: 'primary'  },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: `var(--clr-${s.color}-bg)`, color: `var(--clr-${s.color})` }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '2px solid var(--clr-border)' }}>
        {STATUS_OPTS.map(opt => (
          <button key={opt.value} onClick={() => setStatusFilter(opt.value)} style={{
            padding: '9px 16px', fontSize: '0.875rem',
            fontWeight: statusFilter === opt.value ? 600 : 500,
            color: statusFilter === opt.value ? 'var(--clr-primary)' : 'var(--clr-text-2)',
            background: 'none', border: 'none',
            borderBottom: `2px solid ${statusFilter === opt.value ? 'var(--clr-primary)' : 'transparent'}`,
            marginBottom: -2, cursor: 'pointer', fontFamily: 'var(--font-body)',
            transition: 'all 0.15s',
          }}>
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading payments…" />
        </div>
      ) : payments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💳</div>
          <h3>No payments found</h3>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>User</th><th>Book</th>
                  <th>Amount</th><th>Method</th><th>Status</th>
                  <th>Payment ID</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, idx) => (
                  <tr key={p.id}>
                    <td style={{ color: 'var(--clr-text-3)', fontSize: '0.78rem' }}>
                      {pagination.page * pagination.size + idx + 1}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.userName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-3)' }}>{p.userEmail}</div>
                    </td>
                    <td style={{ fontWeight: 500, fontSize: '0.875rem', maxWidth: 180 }}>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.bookTitle}</div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--clr-primary)', fontSize: '0.95rem' }}>
                      ₹{p.amount?.toFixed(2)}
                    </td>
                    <td>
                      <span style={{ fontSize: '0.85rem' }}>
                        {methodIcon[p.method]} {p.method}
                      </span>
                    </td>
                    <td>
                      <span className="admin-payment-status" style={{ background: `${statusColor[p.status]}18`, color: statusColor[p.status] }}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--clr-text-3)' }}>
                      {p.razorpayPaymentId ? p.razorpayPaymentId.slice(0,16) + '…' : '—'}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--clr-text-3)' }}>
                      {fmt(p.paidAt || p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchPayments} />
        </>
      )}

      {/* Cash Payment Modal */}
      <Modal isOpen={showCashModal} onClose={() => setShowCashModal(false)} title="Record Cash Payment">
        <p style={{ color: 'var(--clr-text-2)', marginBottom: 16, fontSize: '0.875rem' }}>
          Record a cash fine payment collected in person. The fine will be marked as paid.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Issued Book ID *</label>
            <input className="form-input" type="number" placeholder="e.g. 42"
              value={cashIssueId} onChange={e => setCashIssueId(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <input className="form-input" type="text" placeholder="e.g. Collected at front desk"
              value={cashNotes} onChange={e => setCashNotes(e.target.value)} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={() => setShowCashModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleCashPayment} disabled={cashProcessing || !cashIssueId}>
            {cashProcessing ? <LoadingSpinner size="sm" text="Recording…" /> : '💵 Record Payment'}
          </button>
        </div>
      </Modal>

      {/* Waive Fine Modal */}
      <Modal isOpen={showWaiveModal} onClose={() => setShowWaiveModal(false)} title="Waive Fine">
        <p style={{ color: 'var(--clr-text-2)', marginBottom: 16, fontSize: '0.875rem' }}>
          Waive the fine for a book issue. The fine will be cleared without payment.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Issued Book ID *</label>
            <input className="form-input" type="number" placeholder="e.g. 42"
              value={waiveIssueId} onChange={e => setWaiveIssueId(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Reason (optional)</label>
            <input className="form-input" type="text" placeholder="e.g. Student hardship waiver"
              value={waiveNotes} onChange={e => setWaiveNotes(e.target.value)} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={() => setShowWaiveModal(false)}>Cancel</button>
          <button className="btn btn-accent" onClick={handleWaiveFine} disabled={waiveProcessing || !waiveIssueId}>
            {waiveProcessing ? <LoadingSpinner size="sm" text="Waiving…" /> : '🎁 Waive Fine'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminPaymentsPage;
