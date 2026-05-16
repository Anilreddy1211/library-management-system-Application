import { useState, useEffect, useCallback } from 'react';
import { Link }                from 'react-router-dom';
import { reservationService }  from '../services/reservationService';
import { useToast }            from '../context/ToastContext';
import Pagination              from '../components/common/Pagination';
import LoadingSpinner          from '../components/common/LoadingSpinner';
import Modal                   from '../components/common/Modal';
import './MyReservationsPage.css';

const statusColors = {
  PENDING:   { bg: 'var(--clr-primary-bg)',  color: 'var(--clr-primary)', label: 'In Queue'   },
  NOTIFIED:  { bg: '#EEF8F0',                color: 'var(--clr-success)', label: '📢 Ready!'   },
  FULFILLED: { bg: 'var(--clr-success-bg)',  color: 'var(--clr-success)', label: 'Fulfilled'   },
  CANCELLED: { bg: 'var(--clr-surface-2)',   color: 'var(--clr-text-3)',  label: 'Cancelled'   },
  EXPIRED:   { bg: 'var(--clr-danger-bg)',   color: 'var(--clr-danger)',  label: 'Expired'     },
};

const MyReservationsPage = () => {
  const { success, error: toastError } = useToast();
  const [reservations, setReservations] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [pagination,   setPagination]   = useState({ page: 0, totalPages: 0, totalElements: 0, size: 10 });
  const [cancelling,   setCancelling]   = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  const fetchReservations = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const res  = await reservationService.getMyReservations({ page, size: pagination.size });
      const data = res.data.data;
      setReservations(data.content);
      setPagination(p => ({ ...p, page: data.page, totalPages: data.totalPages, totalElements: data.totalElements }));
    } catch {
      toastError('Failed to load your reservations.');
    } finally {
      setLoading(false);
    }
  }, [pagination.size]);

  useEffect(() => { fetchReservations(0); }, []);

  const handleCancel = async () => {
    if (!confirmCancel) return;
    setCancelling(confirmCancel.id);
    try {
      await reservationService.cancelReservation(confirmCancel.id);
      success(`Reservation for "${confirmCancel.bookTitle}" cancelled.`);
      setConfirmCancel(null);
      fetchReservations(pagination.page);
    } catch (err) {
      toastError(err?.response?.data?.message || 'Failed to cancel reservation.');
    } finally {
      setCancelling(null);
    }
  };

  const fmt = (d) => d
    ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

  const fmtDate = (d) => d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1>My Reservations</h1>
          <p>Books you've queued for — we'll notify you when they're available</p>
        </div>
        <Link to="/books" className="btn btn-primary">Browse More Books</Link>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading your reservations…" />
        </div>
      ) : reservations.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔖</div>
          <h3>No reservations yet</h3>
          <p>When a book you want is unavailable, you can reserve it and we'll notify you when it's back.</p>
          <Link to="/books" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Browse Books</Link>
        </div>
      ) : (
        <>
          <div className="reservations-list">
            {reservations.map(res => {
              const sc = statusColors[res.status] || statusColors.PENDING;
              const isNotified = res.status === 'NOTIFIED';
              const canCancel  = res.status === 'PENDING' || res.status === 'NOTIFIED';

              return (
                <div key={res.id} className={`reservation-card card ${isNotified ? 'reservation-notified' : ''}`}>
                  <div className="res-icon">{isNotified ? '🔔' : '🔖'}</div>

                  <div className="res-body">
                    <div className="res-top">
                      <div>
                        <Link to={`/books/${res.bookId}`} className="res-title">{res.bookTitle}</Link>
                        <div className="res-author">by {res.bookAuthor}</div>
                        <div className="res-isbn">ISBN: {res.bookIsbn}</div>
                      </div>
                      <span className="res-status-badge" style={{ background: sc.bg, color: sc.color }}>
                        {sc.label}
                      </span>
                    </div>

                    {/* NOTIFIED banner */}
                    {isNotified && (
                      <div className="res-ready-banner">
                        <span>🎉</span>
                        <div>
                          <strong>This book is available for you!</strong>
                          <div style={{ fontSize: '0.82rem', marginTop: 2 }}>
                            Issue it before <strong>{fmt(res.expiresAt)}</strong> or your reservation expires.
                          </div>
                        </div>
                        <Link to={`/books/${res.bookId}`} className="btn btn-sm btn-primary">
                          Issue Now →
                        </Link>
                      </div>
                    )}

                    <div className="res-meta">
                      {res.status === 'PENDING' && (
                        <div className="res-queue">
                          <span className="queue-pos">#{res.queuePosition}</span>
                          <span className="queue-label">in queue</span>
                          {res.totalInQueue > 1 && (
                            <span className="queue-total">({res.totalInQueue} total waiting)</span>
                          )}
                        </div>
                      )}
                      <div className="res-dates">
                        <span>Reserved: {fmtDate(res.createdAt)}</span>
                        {res.notifiedAt && <span>· Notified: {fmtDate(res.notifiedAt)}</span>}
                      </div>
                    </div>

                    {canCancel && (
                      <div className="res-actions">
                        <button className="btn btn-sm btn-outline res-cancel-btn"
                          onClick={() => setConfirmCancel(res)}
                          disabled={cancelling === res.id}>
                          {cancelling === res.id ? <LoadingSpinner size="sm" /> : '✕ Cancel Reservation'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination page={pagination.page} totalPages={pagination.totalPages}
            totalElements={pagination.totalElements} size={pagination.size}
            onPageChange={fetchReservations} />
        </>
      )}

      {/* Cancel confirmation */}
      <Modal isOpen={!!confirmCancel} onClose={() => setConfirmCancel(null)} title="Cancel Reservation">
        {confirmCancel && (
          <>
            <p style={{ color: 'var(--clr-text-2)', marginBottom: 8, lineHeight: 1.6 }}>
              Cancel your reservation for <strong>{confirmCancel.bookTitle}</strong>?
            </p>
            {confirmCancel.queuePosition > 1 && (
              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                You are currently #{confirmCancel.queuePosition} in the queue. Cancelling will move everyone else up.
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setConfirmCancel(null)}>Keep Reservation</button>
              <button className="btn btn-danger" onClick={handleCancel} disabled={!!cancelling}>
                {cancelling ? <LoadingSpinner size="sm" text="Cancelling…" /> : 'Yes, Cancel'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default MyReservationsPage;
