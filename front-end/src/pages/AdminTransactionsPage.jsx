import { useState, useEffect, useCallback } from 'react';
import { useLocation }   from 'react-router-dom';
import { issueService }  from '../services/issueService';
import { adminService }  from '../services/adminService';
import { useToast }      from '../context/ToastContext';
import Pagination        from '../components/common/Pagination';
import LoadingSpinner    from '../components/common/LoadingSpinner';
import Modal             from '../components/common/Modal';

const STATUS_OPTS = [
  { value: '',         label: 'All'      },
  { value: 'ISSUED',   label: 'Issued'   },
  { value: 'RETURNED', label: 'Returned' },
  { value: 'OVERDUE',  label: 'Overdue'  },
  { value: 'LOST',     label: 'Lost'     },
  { value: 'PAID',     label: '✅ Paid'   },
];

const AdminTransactionsPage = () => {
  const location   = useLocation();
  const initStatus = new URLSearchParams(location.search).get('status') || '';
  const { success, error: toastError } = useToast();

  const [issues,       setIssues]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [pagination,   setPagination]   = useState({ page: 0, totalPages: 0, totalElements: 0, size: 15 });
  const [statusFilter, setStatusFilter] = useState(initStatus);
  const [actionIssue,  setActionIssue]  = useState(null);   // issue for action modal
  const [actionTab,    setActionTab]    = useState('return');// 'return' | 'lost'
  const [remarks,      setRemarks]      = useState('');
  const [processing,   setProcessing]   = useState(false);

  const fetchIssues = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res  = await issueService.getAllIssues({ page, size: pagination.size, status: statusFilter || undefined });
      const data = res.data.data;
      setIssues(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch { toastError('Failed to load transactions.'); }
    finally  { setLoading(false); }
  }, [statusFilter, pagination.size]);

  useEffect(() => { fetchIssues(0); }, [statusFilter]);

  const openAction = (issue) => {
    setActionIssue(issue);
    setActionTab('return');
    setRemarks('');
  };

  const handleAction = async () => {
    if (!actionIssue) return;
    setProcessing(true);
    try {
      if (actionTab === 'waive') {
        await adminService.waiveFine(actionIssue.id);
        success(`Fine waived for "${actionIssue.bookTitle}".`);
      } else {
        await issueService.returnBook(actionIssue.id, {
          remarks,
          action: actionTab === 'lost' ? 'LOST' : 'RETURN',
        });
        success(actionTab === 'lost'
          ? `"${actionIssue.bookTitle}" marked as lost.`
          : `"${actionIssue.bookTitle}" returned successfully.`
        );
      }
      setActionIssue(null);
      setRemarks('');
      fetchIssues(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Action failed.');
    } finally {
      setProcessing(false);
    }
  };

  const fmt = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  const statusBadge = (issue) => {
    if (issue.status === 'PAID')     return <span className="badge badge-returned" style={{ background:'#EDF5EE',color:'#2C5F2E' }}>✅ Paid</span>;
    if (issue.status === 'RETURNED') return <span className="badge badge-returned">Returned</span>;
    if (issue.status === 'LOST')     return <span className="badge badge-lost">Lost</span>;
    if (issue.overdue || issue.status === 'OVERDUE') return <span className="badge badge-overdue">Overdue</span>;
    return <span className="badge badge-issued">Issued</span>;
  };

  const canAct = (issue) => issue.status === 'ISSUED' || issue.status === 'OVERDUE';

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>All Transactions</h1>
        <p>{pagination.totalElements} total records</p>
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '2px solid var(--clr-border)', overflowX: 'auto' }}>
        {STATUS_OPTS.map(opt => (
          <button key={opt.value} onClick={() => setStatusFilter(opt.value)} style={{
            padding: '9px 18px', fontSize: '0.875rem',
            fontWeight: statusFilter === opt.value ? 600 : 500,
            color: statusFilter === opt.value ? 'var(--clr-primary)' : 'var(--clr-text-2)',
            background: 'none', border: 'none',
            borderBottom: `2px solid ${statusFilter === opt.value ? 'var(--clr-primary)' : 'transparent'}`,
            marginBottom: -2, cursor: 'pointer', whiteSpace: 'nowrap',
            transition: 'all 0.15s', fontFamily: 'var(--font-body)',
          }}>
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading transactions…" />
        </div>
      ) : issues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No transactions found</h3>
          <p>{statusFilter ? `No ${statusFilter.toLowerCase()} transactions.` : 'No transactions recorded yet.'}</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Book</th><th>Borrower</th>
                  <th>Issued</th><th>Due</th><th>Returned</th>
                  <th>Status</th><th>Fine</th><th>Paid</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue, idx) => (
                  <tr key={issue.id} style={
                    issue.status === 'LOST'
                      ? { background: '#FFFAFA' }
                      : (issue.overdue || issue.status === 'OVERDUE')
                        ? { background: 'rgba(155,44,44,0.025)' }
                        : {}
                  }>
                    <td style={{ color: 'var(--clr-text-3)', fontSize: '0.78rem' }}>
                      {pagination.page * pagination.size + idx + 1}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{issue.bookTitle}</div>
                      <div style={{ color: 'var(--clr-text-3)', fontSize: '0.75rem' }}>{issue.bookIsbn}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{issue.userName}</div>
                      <div style={{ color: 'var(--clr-text-3)', fontSize: '0.75rem' }}>{issue.userEmail}</div>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{fmt(issue.issueDate)}</td>
                    <td style={{
                      fontSize: '0.85rem',
                      color: (issue.overdue || issue.status === 'OVERDUE') ? 'var(--clr-danger)' : 'inherit',
                      fontWeight: (issue.overdue || issue.status === 'OVERDUE') ? 600 : 400
                    }}>
                      {fmt(issue.dueDate)}
                      {(issue.overdue || issue.status === 'OVERDUE') && issue.daysOverdue > 0 && (
                        <div style={{ fontSize: '0.72rem' }}>{issue.daysOverdue}d late</div>
                      )}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--clr-text-3)' }}>
                      {fmt(issue.returnDate)}
                    </td>
                    <td>{statusBadge(issue)}</td>
                    <td style={{
                      fontWeight: 600, fontSize: '0.875rem',
                      color: issue.totalFine > 0 ? 'var(--clr-danger)' : 'var(--clr-text-3)'
                    }}>
                      {issue.totalFine > 0 ? `₹${issue.totalFine.toFixed(0)}` : '—'}
                    </td>
                    <td>
                      {issue.totalFine > 0 ? (
                        <span style={{
                          fontSize: '0.75rem', fontWeight: 600,
                          color: issue.finePaid ? 'var(--clr-success)' : 'var(--clr-danger)'
                        }}>
                          {issue.finePaid ? '✓ Paid' : '✗ Unpaid'}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      {canAct(issue) && (
                        <button className="btn btn-sm btn-outline" onClick={() => openAction(issue)}>
                          📦 Action
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchIssues} />
        </>
      )}

      {/* Admin Action Modal */}
      <Modal isOpen={!!actionIssue} onClose={() => !processing && setActionIssue(null)} title="Transaction Action">
        {actionIssue && (
          <>
            {/* Book/user info */}
            <div style={{
              display: 'flex', gap: 14, padding: '14px 16px',
              background: 'var(--clr-bg)', borderRadius: 'var(--radius-sm)', marginBottom: 20
            }}>
              <div style={{
                width: 44, height: 44, background: 'var(--clr-primary-bg)',
                borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0
              }}>
                {actionIssue.status === 'OVERDUE' ? '⚠️' : '📖'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{actionIssue.bookTitle}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-2)' }}>
                  Borrowed by <strong>{actionIssue.userName}</strong>
                </div>
                {(actionIssue.overdue || actionIssue.status === 'OVERDUE') && actionIssue.totalFine > 0 && (
                  <div style={{
                    marginTop: 6, padding: '4px 10px', display: 'inline-block',
                    background: 'var(--clr-danger-bg)', color: 'var(--clr-danger)',
                    borderRadius: 100, fontSize: '0.78rem', fontWeight: 600
                  }}>
                    ⚠️ {actionIssue.daysOverdue}d overdue — Fine: ₹{actionIssue.daysOverdue}
                  </div>
                )}
              </div>
            </div>

            {/* Action tabs — admin has 3 options */}
            <div style={{
              display: 'flex', border: '1.5px solid var(--clr-border)',
              borderRadius: 'var(--radius-sm)', overflow: 'hidden', marginBottom: 20
            }}>
              {[
                { key: 'return', label: '↩ Return',    activeColor: 'var(--clr-primary-bg)',  textColor: 'var(--clr-primary)'  },
                { key: 'lost',   label: '❌ Mark Lost', activeColor: 'var(--clr-danger-bg)',   textColor: 'var(--clr-danger)'   },
                { key: 'waive',  label: '🎁 Waive Fine',activeColor: '#EEF8F0',               textColor: 'var(--clr-success)'  },
              ].map((tab, i) => (
                <button key={tab.key} onClick={() => setActionTab(tab.key)} style={{
                  flex: 1, padding: '10px 8px', fontSize: '0.82rem', fontWeight: 500,
                  background: actionTab === tab.key ? tab.activeColor : 'var(--clr-surface-2)',
                  color: actionTab === tab.key ? tab.textColor : 'var(--clr-text-2)',
                  border: 'none', borderRight: i < 2 ? '1px solid var(--clr-border)' : 'none',
                  cursor: 'pointer', fontFamily: 'var(--font-body)',
                  fontWeight: actionTab === tab.key ? 700 : 500,
                  transition: 'all var(--transition)',
                }}>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {actionTab === 'return' && (
              <>
                <p style={{ fontSize: '0.875rem', color: 'var(--clr-text-2)', marginBottom: 14, lineHeight: 1.55 }}>
                  Mark this book as returned and increment available copies.
                </p>
                <div className="form-group" style={{ marginBottom: 16 }}>
                  <label className="form-label">Remarks (optional)</label>
                  <textarea className="form-input" value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="Condition notes…" rows={2} style={{ resize: 'vertical' }} />
                </div>
                <div className="modal-footer">
                  <button className="btn btn-outline" onClick={() => setActionIssue(null)} disabled={processing}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAction} disabled={processing}>
                    {processing ? <LoadingSpinner size="sm" text="Processing…" /> : '✅ Confirm Return'}
                  </button>
                </div>
              </>
            )}

            {actionTab === 'lost' && (
              <>
                <div style={{
                  padding: 14, background: 'var(--clr-danger-bg)',
                  border: '1.5px solid #F9BFBF', borderRadius: 'var(--radius-sm)',
                  marginBottom: 14, fontSize: '0.85rem', color: 'var(--clr-danger)', lineHeight: 1.6
                }}>
                  <strong>Mark as Lost:</strong> The book will be marked as lost and will
                  <strong> NOT</strong> be returned to stock. The borrower's fine remains active.
                </div>
                <div className="form-group" style={{ marginBottom: 16 }}>
                  <label className="form-label">Reason / Notes</label>
                  <textarea className="form-input" value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. Borrower reported book stolen, damaged beyond repair…"
                    rows={3} style={{ resize: 'vertical' }} />
                </div>
                <div className="modal-footer">
                  <button className="btn btn-outline" onClick={() => setActionIssue(null)} disabled={processing}>Cancel</button>
                  <button className="btn btn-danger" onClick={handleAction} disabled={processing}>
                    {processing ? <LoadingSpinner size="sm" text="Processing…" /> : '❌ Confirm Lost'}
                  </button>
                </div>
              </>
            )}

            {actionTab === 'waive' && (
              <>
                <div style={{
                  padding: 14, background: '#EEF8F0',
                  border: '1.5px solid #A7D9B8', borderRadius: 'var(--radius-sm)',
                  marginBottom: 14, fontSize: '0.85rem', color: 'var(--clr-success)', lineHeight: 1.6
                }}>
                  <strong>Waive Fine:</strong> The outstanding fine of
                  <strong> ₹{(actionIssue.totalFine || 0).toFixed(0)}</strong> will be cleared
                  without payment. A payment record will be created with method = WAIVED.
                </div>
                <div className="form-group" style={{ marginBottom: 16 }}>
                  <label className="form-label">Reason for waiver</label>
                  <textarea className="form-input" value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. Student hardship, system error, first-time offence…"
                    rows={2} style={{ resize: 'vertical' }} />
                </div>
                <div className="modal-footer">
                  <button className="btn btn-outline" onClick={() => setActionIssue(null)} disabled={processing}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAction} disabled={processing}
                    style={{ background: 'var(--clr-success)' }}>
                    {processing ? <LoadingSpinner size="sm" text="Waiving…" /> : '🎁 Confirm Waiver'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </Modal>
    </div>
  );
};

export default AdminTransactionsPage;
