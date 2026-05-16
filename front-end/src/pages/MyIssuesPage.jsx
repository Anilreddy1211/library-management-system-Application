import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { issueService }  from '../services/issueService';
import { useToast }      from '../context/ToastContext';
import Pagination        from '../components/common/Pagination';
import LoadingSpinner    from '../components/common/LoadingSpinner';
import Modal             from '../components/common/Modal';
import './MyIssuesPage.css';

const STATUS_OPTS = [
  { value: '',         label: 'All Issues'       },
  { value: 'ISSUED',   label: 'Currently Issued' },
  { value: 'RETURNED', label: 'Returned'         },
  { value: 'OVERDUE',  label: 'Overdue'          },
  { value: 'LOST',     label: 'Lost'             },
  { value: 'PAID',     label: '✅ Paid'           },
];

const MyIssuesPage = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const initStatus = new URLSearchParams(location.search).get('status') || '';
  const { success, error: toastError } = useToast();

  const [issues,     setIssues]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 0, totalElements: 0, size: 10 });
  const [status,     setStatus]     = useState(initStatus);

  // Action modal state
  const [actionIssue, setActionIssue]   = useState(null); // the issue being acted on
  const [actionTab,   setActionTab]     = useState('return'); // 'return' | 'lost'
  const [remarks,     setRemarks]       = useState('');
  const [processing,  setProcessing]    = useState(false);

  const fetchIssues = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res  = await issueService.getMyIssues({ page, size: pagination.size, status: status || undefined });
      const data = res.data.data;
      setIssues(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch {
      toastError('Failed to load your issues. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [status, pagination.size]);

  useEffect(() => { fetchIssues(0); }, [status]);

  const openActionModal = (issue) => {
    setActionIssue(issue);
    setActionTab('return');
    setRemarks('');
  };

  const handleAction = async () => {
    if (!actionIssue) return;
    setProcessing(true);
    try {
      await issueService.returnBook(actionIssue.id, {
        remarks,
        action: actionTab === 'lost' ? 'LOST' : 'RETURN',
      });

      if (actionTab === 'lost') {
        toastError(`"${actionIssue.bookTitle}" reported as lost. Please contact the library.`);
      } else {
        success(`"${actionIssue.bookTitle}" returned successfully!`);
      }

      setActionIssue(null);
      setRemarks('');
      fetchIssues(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const fmt = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  const statusBadge = (issue) => {
    if (issue.status === 'PAID')     return <span className="badge badge-returned" style={{ background: '#EDF5EE', color: '#2C5F2E' }}>✅ Paid</span>;
    if (issue.status === 'RETURNED') return <span className="badge badge-returned">Returned</span>;
    if (issue.status === 'LOST')     return <span className="badge badge-lost">Lost</span>;
    if (issue.overdue || issue.status === 'OVERDUE') return <span className="badge badge-overdue">Overdue</span>;
    return <span className="badge badge-issued">Issued</span>;
  };

  const dueLabel = (issue) => {
    if (issue.status !== 'ISSUED' && issue.status !== 'OVERDUE') return null;
    const diff = Math.ceil((new Date(issue.dueDate) - new Date()) / 86400000);
    if (diff < 0)  return <span className="due-overdue">⚠️ {Math.abs(diff)}d overdue · ₹{Math.abs(diff)} fine</span>;
    if (diff <= 3) return <span className="due-soon">⏰ Due in {diff} day{diff !== 1 ? 's' : ''}</span>;
    return <span className="due-ok">📅 Due {fmt(issue.dueDate)}</span>;
  };

  const canAct = (issue) =>
    issue.status === 'ISSUED' || issue.status === 'OVERDUE';

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>My Issues</h1>
        <p>Track all your borrowed books</p>
      </div>

      {/* Status tabs */}
      <div className="status-tabs">
        {STATUS_OPTS.map(opt => (
          <button key={opt.value}
            className={`status-tab ${status === opt.value ? 'active' : ''}`}
            onClick={() => setStatus(opt.value)}>
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading your issues…" />
        </div>
      ) : issues.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No issues found</h3>
          <p>{status ? `No ${status.toLowerCase()} issues.` : 'You have not borrowed any books yet.'}</p>
        </div>
      ) : (
        <>
          <div className="issues-list">
            {issues.map(issue => (
              <div key={issue.id}
                className={`issue-card card ${
                  issue.status === 'LOST' ? 'issue-lost' :
                  (issue.overdue || issue.status === 'OVERDUE') ? 'issue-overdue' : ''
                }`}>

                <div className="issue-card-left">
                  <div className={`issue-card-book-icon ${issue.status === 'LOST' ? 'icon-lost' : ''}`}>
                    {issue.status === 'LOST' ? '❌' : '📖'}
                  </div>
                </div>

                <div className="issue-card-body">
                  <div className="issue-card-top">
                    <div>
                      <h3 className="issue-card-title">{issue.bookTitle}</h3>
                      <p className="issue-card-author">by {issue.bookAuthor}</p>
                      <p className="issue-card-isbn">ISBN: {issue.bookIsbn}</p>
                    </div>
                    <div>{statusBadge(issue)}</div>
                  </div>

                  <div className="issue-card-dates">
                    <div className="date-item">
                      <span className="date-label">Issued</span>
                      <span className="date-value">{fmt(issue.issueDate)}</span>
                    </div>
                    <div className="date-item">
                      <span className="date-label">Due</span>
                      <span className="date-value"
                        style={(issue.overdue || issue.status === 'OVERDUE')
                          ? { color: 'var(--clr-danger)', fontWeight: 700 } : {}}>
                        {fmt(issue.dueDate)}
                      </span>
                    </div>
                    {issue.returnDate && (
                      <div className="date-item">
                        <span className="date-label">
                          {issue.status === 'LOST' ? 'Reported' : 'Returned'}
                        </span>
                        <span className="date-value">{fmt(issue.returnDate)}</span>
                      </div>
                    )}
                    {issue.totalFine > 0 && (
                      <div className="date-item">
                        <span className="date-label">Fine</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="date-value fine-amount">₹{issue.totalFine.toFixed(2)} total</span>
                          {issue.lostFine > 0 && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--clr-danger)' }}>
                              📕 Book: ₹{issue.lostFine.toFixed(2)}
                              {issue.overdueFine > 0 && ` + ⏰ Late: ₹${issue.overdueFine.toFixed(2)}`}
                            </span>
                          )}
                          {issue.lostFine === 0 && issue.overdueFine > 0 && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--clr-danger)' }}>
                              ⏰ {issue.daysOverdue}d × ₹{issue.finePerDay}/day
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Remarks for lost/returned */}
                  {issue.remarks && (
                    <div className="issue-remarks">
                      <span className="remarks-icon">📝</span>
                      <span>{issue.remarks}</span>
                    </div>
                  )}

                  <div className="issue-card-footer">
                    <div>{dueLabel(issue)}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {/* Pay Fine button */}
                      {(issue.overdue || issue.status === 'OVERDUE' || issue.status === 'LOST')
                        && issue.totalFine > 0 && !issue.finePaid && (
                        <button className="btn btn-sm btn-accent" onClick={() => {
                          sessionStorage.setItem('paymentState', JSON.stringify({ issue }));
                          navigate('/pay');
                        }}>
                          💳 Pay ₹{(issue.totalFine || 0).toFixed(2)} Fine
                        </button>
                      )}
                      {issue.finePaid && (
                        <span className="badge badge-returned" style={{ alignSelf: 'center' }}>✓ Fine Paid</span>
                      )}
                      {/* Return / Lost action button */}
                      {canAct(issue) && (
                        <button className="btn btn-sm btn-outline"
                          onClick={() => openActionModal(issue)}
                          disabled={processing}>
                          📦 Return / Lost
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchIssues} />
        </>
      )}

      {/* ── Action Modal: Return or Report Lost ── */}
      <Modal
        isOpen={!!actionIssue}
        onClose={() => !processing && setActionIssue(null)}
        title="Book Action"
      >
        {actionIssue && (
          <>
            {/* Book info */}
            <div className="action-book-info">
              <div className="action-book-thumb">
                {actionIssue.status === 'OVERDUE' ? '⚠️' : '📖'}
              </div>
              <div>
                <div className="action-book-title">{actionIssue.bookTitle}</div>
                <div className="action-book-author">by {actionIssue.bookAuthor}</div>
                {(actionIssue.overdue || actionIssue.status === 'OVERDUE') && actionIssue.totalFine > 0 && (
                  <div className="action-fine-pill">
                    ⚠️ {actionIssue.daysOverdue}d overdue — Fine: ₹{actionIssue.daysOverdue}
                  </div>
                )}
              </div>
            </div>

            {/* Action tabs */}
            <div className="action-tabs">
              <button
                className={`action-tab ${actionTab === 'return' ? 'active-return' : ''}`}
                onClick={() => setActionTab('return')}>
                ↩ Return Book
              </button>
              <button
                className={`action-tab ${actionTab === 'lost' ? 'active-lost' : ''}`}
                onClick={() => setActionTab('lost')}>
                ❌ Report as Lost
              </button>
            </div>

            {/* Return tab content */}
            {actionTab === 'return' && (
              <div className="action-tab-content">
                <p className="action-tab-description">
                  Confirm that you are returning this book to the library.
                  {(actionIssue.overdue || actionIssue.status === 'OVERDUE') && actionIssue.totalFine > 0
                    ? ' Your overdue fine will be recorded and must be paid separately.'
                    : ' The book will be marked as returned and made available for others.'}
                </p>
                <div className="form-group">
                  <label className="form-label">Condition / Remarks (optional)</label>
                  <textarea className="form-input"
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. Good condition, minor cover wear…"
                    rows={2}
                    style={{ resize: 'vertical' }} />
                </div>
                <div className="modal-footer">
                  <button className="btn btn-outline" onClick={() => setActionIssue(null)} disabled={processing}>
                    Cancel
                  </button>
                  <button className="btn btn-primary" onClick={handleAction} disabled={processing}>
                    {processing
                      ? <LoadingSpinner size="sm" text="Processing…" />
                      : '✅ Confirm Return'}
                  </button>
                </div>
              </div>
            )}

            {/* Lost tab content */}
            {actionTab === 'lost' && (
              <div className="action-tab-content">
                <div className="lost-warning-box">
                  <span className="lost-warning-icon">⚠️</span>
                  <div>
                    <div className="lost-warning-title">Reporting as Lost</div>
                    <ul className="lost-warning-list">
                      <li>The book will be permanently marked as <strong>Lost</strong></li>
                      <li>The copy will <strong>not</strong> be returned to the library stock</li>
                      <li>Any outstanding fine will still apply</li>
                      <li>Please contact the library for replacement cost</li>
                    </ul>
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: 16 }}>
                  <label className="form-label">How was it lost? (optional but helpful)</label>
                  <textarea className="form-input"
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. Lost during travel, damaged beyond repair, stolen…"
                    rows={3}
                    style={{ resize: 'vertical' }} />
                </div>
                <div className="modal-footer">
                  <button className="btn btn-outline" onClick={() => setActionIssue(null)} disabled={processing}>
                    Cancel
                  </button>
                  <button className="btn btn-danger" onClick={handleAction} disabled={processing}>
                    {processing
                      ? <LoadingSpinner size="sm" text="Reporting…" />
                      : '❌ Confirm Book Lost'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
};

export default MyIssuesPage;
